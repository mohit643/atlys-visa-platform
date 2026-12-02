"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, FileImage, LoaderCircle, ScanLine, Sparkles, Upload, WandSparkles } from "lucide-react";
import { extractPassport, processPhoto, uploadDocument } from "../lib/api";

export default function AiDocumentUploader({ onPassportExtracted = () => {}, onPassportUploaded = () => {}, onSelfieReady = () => {} }) {
  const passportRef = useRef(null);
  const selfieRef = useRef(null);
  const [passportPreview, setPassportPreview] = useState("");
  const [selfiePreview, setSelfiePreview] = useState("");
  const [scanning, setScanning] = useState(false);
  const [passportReady, setPassportReady] = useState(false);
  const [selfieReady, setSelfieReady] = useState(false);
  const [showAiPhoto, setShowAiPhoto] = useState(true);
  const [passportData, setPassportData] = useState({});
  const [fileError, setFileError] = useState("");
  const [photoResult, setPhotoResult] = useState(null);

  useEffect(() => () => {
    if (passportPreview) URL.revokeObjectURL(passportPreview);
    if (selfiePreview) URL.revokeObjectURL(selfiePreview);
  }, [passportPreview, selfiePreview]);

  async function selectPassport(file) {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setFileError("Choose a JPG or PNG image under 5 MB.");
      return;
    }
    setFileError("");
    setPassportPreview(URL.createObjectURL(file));
    setScanning(true);
    setPassportReady(false);
    setPassportData({});
    onPassportExtracted({});
    onPassportUploaded(null);
    try {
      const document = await uploadDocument(file);
      onPassportUploaded(document);
      const extracted = await extractPassport(document);
      const data = Object.fromEntries(Object.entries(extracted).map(([key, value]) => [key, value || ""]));
      setPassportData(data);
      setPassportReady(true);
      onPassportExtracted(data);
    } catch (error) {
      setFileError(error.message || "Passport processing failed. Please try again.");
    } finally {
      setScanning(false);
    }
  }

  async function selectSelfie(file) {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setFileError("Choose a JPG or PNG image under 5 MB.");
      return;
    }
    setFileError("");
    setSelfiePreview(URL.createObjectURL(file));
    setSelfieReady(false);
    setPhotoResult(null);
    onSelfieReady(false, null);
    try {
      const document = await uploadDocument(file);
      const result = await processPhoto(document);
      setPhotoResult(result);
      setSelfieReady(Boolean(result.compliance?.compliant));
      onSelfieReady(Boolean(result.compliance?.compliant), document);
      if (!result.compliance?.compliant) {
        setFileError(result.compliance?.issues?.join(" ") || "This photo did not pass the visa photo checks. Please upload another.");
      }
    } catch (error) {
      setFileError(error.message || "Photo processing failed. Please try again.");
      onSelfieReady(false, null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4">
        <div className="flex gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm"><Sparkles size={19} /></span>
          <div>
            <p className="text-sm font-bold text-ink">Let AI handle the details</p>
            <p className="mt-1 text-xs leading-5 text-muted">We&apos;ll scan your passport and check your photo. You can review every detail before submitting.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-extrabold text-ink">Passport photo page</p>
              <p className="mt-1 text-xs text-muted">JPG or PNG · keep all corners visible</p>
            </div>
            {passportReady && <CheckCircle2 className="text-emerald-500" size={20} />}
          </div>
          <input ref={passportRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={(event) => selectPassport(event.target.files?.[0])} />
          <button
            type="button"
            onClick={() => passportRef.current?.click()}
            className={`mt-4 flex min-h-36 w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed text-center transition ${
              passportPreview ? "border-blue-200 bg-slate-50" : "border-slate-200 bg-slate-50/70 hover:border-brand-300 hover:bg-brand-50/50"
            }`}
          >
            {passportPreview ? (
              <img src={passportPreview} alt="Passport upload preview" className="h-36 w-full object-contain p-2" />
            ) : (
              <>
                <span className="mb-2 grid h-10 w-10 place-items-center rounded-full bg-white text-brand-600 shadow-sm"><Upload size={18} /></span>
                <span className="text-sm font-bold text-ink">Upload passport page</span>
                <span className="mt-1 text-xs text-muted">or click to browse</span>
              </>
            )}
          </button>
          {scanning && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-brand-700">
              <LoaderCircle size={15} className="animate-spin" /> AI scanning passport MRZ...
            </div>
          )}
          {passportReady && <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-emerald-700"><ScanLine size={14} /> Passport details extracted</p>}
          {passportReady && <p className="mt-1 text-[10px] text-slate-400">Passport image uploaded securely for processing.</p>}
        </section>

        <section className="rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-extrabold text-ink">Your visa photo</p>
              <p className="mt-1 text-xs text-muted">A clear, front-facing photo works best</p>
            </div>
            {selfieReady && <CheckCircle2 className="text-emerald-500" size={20} />}
          </div>
          <input ref={selfieRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={(event) => selectSelfie(event.target.files?.[0])} />
          <button
            type="button"
            onClick={() => selfieRef.current?.click()}
            className="mt-4 flex min-h-36 w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 transition hover:border-brand-300"
          >
            {selfiePreview ? (
              <div className="grid h-36 w-full grid-cols-2 gap-1 p-2">
                <div className="relative overflow-hidden rounded-lg bg-slate-200">
                  <img src={selfiePreview} alt="Original photo" className="h-full w-full object-cover" />
                  <span className="absolute bottom-1 left-1 rounded bg-black/55 px-1.5 py-1 text-[9px] font-bold text-white">ORIGINAL</span>
                </div>
                <div className={`relative overflow-hidden rounded-lg ${showAiPhoto ? "bg-white ring-2 ring-emerald-200" : "bg-slate-200"}`}>
                  <img src={selfiePreview} alt="AI compliant white background preview" className={`h-full w-full object-cover ${showAiPhoto ? "brightness-110 saturate-75" : ""}`} />
                  <span className="absolute bottom-1 left-1 flex items-center gap-1 rounded bg-emerald-600 px-1.5 py-1 text-[9px] font-bold text-white"><WandSparkles size={10} /> PHOTO PREVIEW</span>
                </div>
              </div>
            ) : (
              <span className="flex flex-col items-center text-center">
                <span className="mb-2 grid h-10 w-10 place-items-center rounded-full bg-white text-brand-600 shadow-sm"><FileImage size={18} /></span>
                <span className="text-sm font-bold text-ink">Upload your photo</span>
                <span className="mt-1 text-xs text-muted">We&apos;ll create a white-background preview</span>
              </span>
            )}
          </button>
          {selfieReady && (
            <div className="mt-3">
              <button type="button" onClick={() => setShowAiPhoto((value) => !value)} className="text-xs font-bold text-brand-700 hover:text-brand-800">
                {showAiPhoto ? "Hide" : "Show"} white-background preview
              </button>
              <p className="mt-2 text-xs font-semibold text-emerald-700">Photo checks passed{photoResult?.processed ? " and background processing completed" : ""}.</p>
            </div>
          )}
          {photoResult?.compliance?.issues?.length > 0 && <p className="mt-3 text-xs leading-5 text-rose-700">{photoResult.compliance.issues.join(" ")}</p>}
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-extrabold text-ink">Passport details</p>
            <p className="mt-1 text-xs text-muted">{passportReady ? "AI-filled from your uploaded passport — make sure everything looks right." : "Upload a passport photo to fill these in automatically."}</p>
          </div>
          {passportReady && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">AI CHECKED</span>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["First name", "firstName"],
            ["Last name", "lastName"],
            ["Passport number", "passportNumber"],
            ["Date of birth", "dob"],
            ["Expiry date", "expiryDate"]
          ].map(([label, key]) => (
            <label key={key} className="text-xs font-semibold text-slate-600">
              {label}
              <input
                type={key === "dob" || key === "expiryDate" ? "date" : "text"}
                value={passportData[key] || ""}
                onChange={(event) => {
                  const next = { ...passportData, [key]: event.target.value };
                  setPassportData(next);
                  onPassportExtracted(next);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-ink outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-blue-50"
              />
            </label>
          ))}
        </div>
      </section>
      {fileError && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{fileError}</p>}
    </div>
  );
}
