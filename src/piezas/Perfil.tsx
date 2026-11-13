import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C } from "../ui/tema";

/** Foto de perfil de las cuentas (se ve en círculo: todo lo importante va centrado). */
export const Perfil: React.FC<{ fondo: "tinta" | "papel" }> = ({ fondo }) => (
  <AbsoluteFill style={{ background: fondo === "tinta" ? C.tinta : C.papel, alignItems: "center", justifyContent: "center" }}>
    {fondo === "tinta" ? (
      <AbsoluteFill style={{ background: "radial-gradient(60% 60% at 50% 42%, rgba(34,197,94,0.30), rgba(34,197,94,0) 70%)" }} />
    ) : (
      <AbsoluteFill style={{ background: "radial-gradient(60% 60% at 50% 40%, #FFFFFF, rgba(255,255,255,0) 72%)" }} />
    )}
    <div
      style={{
        position: "absolute",
        left: "30%",
        right: "30%",
        top: "85%",
        height: 54,
        borderRadius: "50%",
        background: fondo === "tinta" ? "rgba(0,0,0,0.45)" : "rgba(14,31,21,0.16)",
        filter: "blur(22px)",
      }}
    />
    <Img src={staticFile("marca/trico_pulgar.png")} style={{ height: 800, position: "relative", top: 18, left: -8 }} />
  </AbsoluteFill>
);
