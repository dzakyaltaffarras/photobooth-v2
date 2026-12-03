"use client";

import React, { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import LivePhotobooth from "@/components/LivePhotobooth";

function LiveRoomContent() {
  const params = useParams();
  const searchParams = useSearchParams();

  const rawCode = typeof params?.code === "string" ? params.code : "";
  const roomCode = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const roleParam = searchParams.get("role");
  const role: "host" | "guest" = roleParam === "host" ? "host" : "guest";

  if (!roomCode || roomCode.length !== 6) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="vintage-card p-6 rounded-2xl text-center max-w-sm">
          <h2 className="font-mono font-black text-xl mb-2">Invalid Room Code</h2>
          <p className="text-sm mb-4">Room code harus terdiri dari 6 karakter.</p>
          <a
            href="/"
            className="vintage-btn inline-block bg-pastelPink px-5 py-2.5 rounded-xl font-bold text-sm"
          >
            Kembali ke Home
          </a>
        </div>
      </div>
    );
  }

  return <LivePhotobooth roomCode={roomCode} role={role} />;
}

export default function LiveRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-mono font-bold">
          Loading Live Room...
        </div>
      }
    >
      <LiveRoomContent />
    </Suspense>
  );
}
