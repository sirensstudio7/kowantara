import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Kowantara News").slice(0, 120);
  const category = (searchParams.get("category") || "BERITA TERKINI").toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FFFFFF",
          padding: "64px 72px",
          borderTop: "12px solid #111111",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid #E5E5E5",
            paddingBottom: "24px",
          }}
        >
          <span
            style={{
              fontSize: 42,
              fontWeight: 700,
              color: "#111111",
              letterSpacing: "-0.02em",
            }}
          >
            Kowantara
          </span>
          <span
            style={{
              fontSize: 18,
              fontFamily: "sans-serif",
              letterSpacing: "0.14em",
              color: "#737373",
            }}
          >
            KOWANTARANEWS.COM
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span
            style={{
              fontSize: 18,
              fontFamily: "sans-serif",
              letterSpacing: "0.14em",
              color: "#991B1B",
              fontWeight: 600,
            }}
          >
            {category}
          </span>
          <div
            style={{
              fontSize: 54,
              fontWeight: 700,
              color: "#111111",
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
            }}
          >
            {title}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #E5E5E5",
            paddingTop: "20px",
            fontSize: 18,
            fontFamily: "sans-serif",
            color: "#555555",
          }}
        >
          <span>Portal Berita Independen Komunitas Warung Nusantara</span>
          <span>Jakarta, Indonesia</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
