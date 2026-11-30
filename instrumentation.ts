// Runs once when the server starts.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Generate missing image variants in the background (doesn't delay startup).
    const { enqueueMissingImages } = await import("@/lib/images");
    enqueueMissingImages().catch((err) => console.error("[images] startup scan failed", err));
  }
}
