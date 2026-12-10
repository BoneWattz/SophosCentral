import DocsView from "@/components/DocsView";

export default function DocsPage() {
  // Optional link to the Sophos Tracker workbook. Kept in an environment variable so it isn't stored in the source code.
  const trackerUrl = process.env.SOPHOS_TRACKER_URL?.startsWith("https://") ? process.env.SOPHOS_TRACKER_URL : null;
  return <DocsView trackerUrl={trackerUrl} />;
}
