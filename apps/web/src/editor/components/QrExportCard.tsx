import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { buildQrUrl } from "@indoor/map-types";
import { PanelCard } from "../../components/ui/PanelCard";
import { InspectorActionButton } from "./InspectorActionButton";

type QrExportCardProps = {
  buildingId: string;
  floorId: string;
  nodeId: string;
  /** Optional human-readable name; printed beneath the QR when present. */
  label?: string;
  /** False while the node still has an optimistic temp id (not yet saved). */
  isPersisted: boolean;
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Renders the deep-link QR for a saved QR node and lets the admin download or
 * print it to physically place at the location. Disabled until the node is
 * saved, because the QR must encode the node's real backend id.
 */
export const QrExportCard = ({
  buildingId,
  floorId,
  nodeId,
  label,
  isPersisted,
}: QrExportCardProps) => {
  const url = buildQrUrl(buildingId, floorId, nodeId);
  // Tag the generated image with the url it was made for so we never show a
  // stale QR when the selection switches to another node.
  const [generated, setGenerated] = useState<{
    url: string;
    dataUrl: string;
  } | null>(null);
  const dataUrl = generated?.url === url ? generated.dataUrl : null;

  useEffect(() => {
    if (!isPersisted) {
      return;
    }

    let isActive = true;
    QRCode.toDataURL(url, { width: 320, margin: 2 })
      .then((value) => {
        if (isActive) setGenerated({ url, dataUrl: value });
      })
      .catch((error) => {
        console.error("Failed to render QR code", error);
      });

    return () => {
      isActive = false;
    };
  }, [url, isPersisted]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `qr-${nodeId}.png`;
    link.click();
  };

  const handlePrint = () => {
    if (!dataUrl) return;
    const printWindow = window.open("", "_blank", "width=420,height=560");
    if (!printWindow) return;
    const labelMarkup = label
      ? `<p style="font-family:sans-serif;font-size:18px;color:#0f172a;">${escapeHtml(label)}</p>`
      : "";
    printWindow.document.write(
      `<html><head><title>QR ${nodeId}</title></head>` +
        `<body style="margin:0;display:flex;flex-direction:column;gap:16px;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;">` +
        `<img src="${dataUrl}" alt="QR code" style="width:320px;height:320px;" />` +
        labelMarkup +
        `</body></html>`,
    );
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <PanelCard title="QR code" subtitle="Print and place at this location">
      {isPersisted ? (
        <>
          <div className="flex justify-center rounded-2xl border border-slate-200 bg-white p-3">
            {dataUrl ? (
              <img src={dataUrl} alt="QR code" className="h-40 w-40" />
            ) : (
              <div className="flex h-40 w-40 items-center justify-center text-xs text-slate-400">
                Generating…
              </div>
            )}
          </div>
          <p className="break-all rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-700">
            {url}
          </p>
          <div className="flex flex-wrap gap-2">
            <InspectorActionButton
              tone="primary"
              icon="download"
              onClick={handleDownload}
              disabled={!dataUrl}
            >
              Download PNG
            </InspectorActionButton>
            <InspectorActionButton
              tone="neutral"
              icon="print"
              onClick={handlePrint}
              disabled={!dataUrl}
            >
              Print
            </InspectorActionButton>
          </div>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-500">
          Saving node...
        </p>
      )}
    </PanelCard>
  );
};
