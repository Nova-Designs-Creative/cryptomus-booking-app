"use client";

export function CopyLinkButton({ url }: { url: string }) {
  const handleCopy = () => {
    navigator.clipboard.writeText(url);
  };

  return (
    <button
      onClick={handleCopy}
      className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:opacity-90"
    >
      Copy Link
    </button>
  );
}
