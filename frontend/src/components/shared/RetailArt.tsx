export function RetailArt({ className = "hero-retail-art", slice = false }: { className?: string; slice?: boolean }) {
  return <svg className={className} preserveAspectRatio={slice ? "xMidYMid slice" : undefined} viewBox="0 0 240 320" aria-hidden="true" focusable="false">
    <defs><linearGradient id="retail-warm" x2="1" y2="1"><stop stopColor="#1E293B" /><stop offset="1" stopColor="#78350F" /></linearGradient></defs>
    <rect width="240" height="320" fill="url(#retail-warm)" />
    <g stroke="#F59E0B" strokeWidth="2" fill="none"><path d="M32 88h176v160H32zM32 116h176M56 248v22m128-22v22M78 44v22m84-22v22" /><path d="M64 152h72v48H64zm72 10h12a13 13 0 010 26h-12M54 210h112M150 130h34v80h-34z" /></g>
    <g fill="#FDE68A"><circle cx="78" cy="72" r="12" /><circle cx="162" cy="72" r="12" /><path d="M48 92h144v7H48z" /></g>
  </svg>;
}
