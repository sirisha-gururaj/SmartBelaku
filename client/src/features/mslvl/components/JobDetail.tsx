import { useEffect, useRef, useState } from "react";
import type { AssignedComplaint } from "../services/mslvl.service";
import StatusBadge from "../../complaints/components/StatusBadge";
import Modal from "../../../components/ui/Modal";

const FAULT_CATEGORIES = [
  "Wire Change", "Light Replacement", "Switch Problem", "Jump Repair",
  "Rust Removal", "Pole Damage", "Cable Fault", "Other",
];

interface Props {
  job: AssignedComplaint;
  onStartWork: () => Promise<void>;
  onMarkCompleted: (data: {
    repair_activities: string[];
    repair_notes: string;
    remarks: string;
    repair_latitude: string;
    repair_longitude: string;
    photos: File[];
  }) => Promise<void>;
}

const JobDetail = ({ job, onStartWork, onMarkCompleted }: Props) => {
  const [starting, setStarting] = useState(false);
  const [activities, setActivities] = useState<string[]>([]);
  const [repairNotes, setRepairNotes] = useState("");
  const [remarks, setRemarks] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [locating, setLocating] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [completing, setCompleting] = useState(false);
  const [missingField, setMissingField] = useState<"activities" | "location" | "photos" | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activitiesRef = useRef<HTMLDivElement>(null);
  const locationRef = useRef<HTMLDivElement>(null);
  const photosRef = useRef<HTMLDivElement>(null);

  const toggleActivity = (a: string) => {
    setActivities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  // Live webcam capture — a plain <input type="file"> never offers a camera
  // option on desktop (only mobile browsers do that in their file chooser),
  // so this gives an explicit "take a photo right now" path on every device.
  useEffect(() => {
    if (!cameraOpen) return;

    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => {
        setCameraError("Could not access the camera. Check browser/site permissions, or use Upload instead.");
        setCameraOpen(false);
      });

    return () => {
      cancelled = true;
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraOpen]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(String(pos.coords.latitude));
        setLongitude(String(pos.coords.longitude));
        setLocating(false);
      },
      () => setLocating(false)
    );
  };

  const openCamera = () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access isn't supported in this browser. Please upload a photo instead.");
      return;
    }
    setCameraError(null);
    setCameraOpen(true);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `repair-photo-${Date.now()}.jpg`, { type: "image/jpeg" });
      setPhotos((prev) => [...prev, file]);
      // Camera stays open so several photos can be captured in one go —
      // closed explicitly via Done or the modal's own close button.
    }, "image/jpeg", 0.9);

    // Capturing a photo also grabs the current location — the explicit
    // button below is just a manual fallback/override.
    handleUseLocation();
  };

  const handleStart = async () => {
    setStarting(true);
    try { await onStartWork(); } finally { setStarting(false); }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setMissingField(null);
    setSubmitError(null);

    if (activities.length === 0) {
      setMissingField("activities");
      activitiesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (!latitude.trim() || !longitude.trim()) {
      setMissingField("location");
      locationRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (photos.length === 0) {
      setMissingField("photos");
      photosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    setCompleting(true);
    try {
      await onMarkCompleted({ repair_activities: activities, repair_notes: repairNotes, remarks, repair_latitude: latitude, repair_longitude: longitude, photos });
    } catch (err: any) {
      setSubmitError(err?.response?.data?.message ?? "Failed to mark completed. Please try again.");
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-2 pb-4 border-b">
        <StatusBadge status={job.status} />
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${job.priority === "HIGH" ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-500"}`}>
          {job.priority} priority
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">Ward</p>
          <p className="text-slate-800 font-medium">Ward {job.ward_number}</p>
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">Fault Category</p>
          <p className="text-slate-800 font-medium break-words">{job.fault_category}</p>
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">Area</p>
        <p className="text-slate-800 break-words">{job.area}</p>
      </div>
      <div>
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">Landmark</p>
        <p className="text-slate-800 break-words">{job.landmark}</p>
      </div>
      {job.description && (
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">Complaint Details</p>
          <p className="text-slate-700 bg-slate-50 rounded-lg p-3 mt-1 break-words">{job.description}</p>
        </div>
      )}

      <div className="pt-2 border-t">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">Contact</p>
        <p className="text-slate-800">{job.citizen_name} · {job.contact_number}</p>
      </div>

      {job.status === "ASSIGNED" && (
        <button onClick={handleStart} disabled={starting} className="w-full bg-teal-700 hover:bg-teal-800 disabled:bg-teal-400 text-white py-3 rounded-lg font-medium text-base">
          {starting ? "Starting..." : "Start Work"}
        </button>
      )}

      {job.status === "IN_PROGRESS" && (
        <form onSubmit={handleComplete} className="space-y-4 pt-2 border-t">
          <div ref={activitiesRef}>
            {missingField === "activities" && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 mb-2">
                Select at least one repair activity.
              </div>
            )}
            <p className="text-sm font-medium text-slate-700 mb-2">Repair Activities <span className="text-red-500">*</span></p>
            <div className="grid grid-cols-2 gap-2">
              {FAULT_CATEGORIES.map((a) => (
                <label key={a} className="flex items-center gap-2 text-sm border rounded-lg p-2 cursor-pointer has-[:checked]:border-teal-600 has-[:checked]:bg-teal-50">
                  <input type="checkbox" checked={activities.includes(a)} onChange={() => toggleActivity(a)} className="accent-teal-700" />
                  {a}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Repair Notes</label>
            <textarea value={repairNotes} onChange={(e) => setRepairNotes(e.target.value)} rows={3} className="w-full border rounded-lg p-3 text-base" placeholder="What was done" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Remarks</label>
            <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} className="w-full border rounded-lg p-3 text-base" placeholder="Any additional remarks" />
          </div>

          <div ref={locationRef}>
            {missingField === "location" && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 mb-2">
                Location is required — capture a photo or tap "Use my current location".
              </div>
            )}
            <label className="block text-sm font-medium text-slate-700 mb-1">Location <span className="text-red-500">*</span></label>
            <div className="grid grid-cols-2 gap-3">
              <input value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="Latitude" inputMode="decimal" className="w-full border rounded-lg p-3 text-base" />
              <input value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="Longitude" inputMode="decimal" className="w-full border rounded-lg p-3 text-base" />
            </div>
            <p className="text-xs text-slate-400 mt-1">Filled in automatically when a photo is captured.</p>
            <button type="button" onClick={handleUseLocation} disabled={locating} className="text-sm text-teal-700 hover:underline mt-1">
              {locating ? "Locating..." : "📍 Use my current location"}
            </button>
          </div>

          <div ref={photosRef}>
            {missingField === "photos" && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 mb-2">
                At least one photo is required.
              </div>
            )}
            <label className="block text-sm font-medium text-slate-700 mb-1">Photos <span className="text-red-500">*</span></label>
            <button type="button" onClick={openCamera} className="border rounded-lg px-3 py-2 text-sm text-teal-700 hover:border-teal-600">
              📷 Open Camera
            </button>
            {cameraError && <p className="text-red-600 text-xs mt-1">{cameraError}</p>}
            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {photos.map((file, i) => {
                  const url = URL.createObjectURL(file);
                  return (
                    <div key={i} className="relative">
                      <button type="button" onClick={() => setViewerUrl(url)}>
                        <img src={url} alt={`Upload ${i + 1}`} className="h-16 w-16 object-cover rounded-lg border hover:opacity-80 transition" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePhoto(i)}
                        className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs leading-none"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {submitError && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">{submitError}</div>}

          <button type="submit" disabled={completing} className="w-full bg-teal-700 hover:bg-teal-800 disabled:bg-teal-400 text-white py-3 rounded-lg font-medium text-base">
            {completing ? "Submitting..." : "Mark Completed"}
          </button>
        </form>
      )}

      {job.status === "COMPLETED" && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <p className="text-amber-800 font-medium text-sm">Awaiting Admin verification</p>
          <p className="text-amber-700 text-xs mt-1">You've marked this complete. Nothing more to do until Admin verifies it.</p>
        </div>
      )}

      {job.status === "CLOSED" && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-800 font-medium text-sm">Verified and closed</p>
        </div>
      )}

      {(job.repair_activities || job.repair_notes || job.remarks) && (
        <div className="pt-2 border-t space-y-2">
          {job.repair_activities && (
            <p className="text-sm"><span className="text-slate-400">Activities done:</span> {job.repair_activities.join(", ")}</p>
          )}
          {job.repair_notes && <p className="text-sm"><span className="text-slate-400">Notes:</span> {job.repair_notes}</p>}
          {job.remarks && <p className="text-sm"><span className="text-slate-400">Remarks:</span> {job.remarks}</p>}
          {job.repair_latitude && job.repair_longitude && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${job.repair_latitude},${job.repair_longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm text-teal-700 hover:underline"
            >
              📍 View repair location on map →
            </a>
          )}
          {job.repair_photo_urls && job.repair_photo_urls.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {job.repair_photo_urls.map((url, i) => (
                <button key={i} type="button" onClick={() => setViewerUrl(url)}>
                  <img src={url} alt={`Repair photo ${i + 1}`} className="h-16 w-16 object-cover rounded-lg border hover:opacity-80 transition" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal isOpen={cameraOpen} onClose={() => setCameraOpen(false)} title="Take Photos" zIndexClass="z-[80]">
        <div className="space-y-3">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video ref={videoRef} autoPlay playsInline muted className="w-full rounded-lg bg-black" />
          <canvas ref={canvasRef} className="hidden" />
          {photos.length > 0 && (
            <p className="text-sm text-slate-500 text-center">{photos.length} photo{photos.length === 1 ? "" : "s"} captured</p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={capturePhoto} className="flex-1 bg-teal-700 hover:bg-teal-800 text-white py-2.5 rounded-lg font-medium text-base">
              Capture
            </button>
            <button type="button" onClick={() => setCameraOpen(false)} className="flex-1 border border-slate-300 text-slate-700 py-2.5 rounded-lg font-medium text-base hover:bg-slate-50">
              Done
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!viewerUrl} onClose={() => setViewerUrl(null)} title="Photo" zIndexClass="z-[80]">
        {viewerUrl && <img src={viewerUrl} alt="Full size" className="w-full rounded-lg" />}
      </Modal>
    </div>
  );
};

export default JobDetail;
