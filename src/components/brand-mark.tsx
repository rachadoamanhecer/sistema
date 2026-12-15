import logo from "@/assets/logo-amanhecer.png.asset.json";

export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src={logo.url}
      alt="Escudo do Amanhecer"
      width={400}
      height={400}
      fetchPriority="high"
      className={`object-contain ${className ?? ""}`}
    />
  );
}