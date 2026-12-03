// Gambar dikecilkan (bawaan maks 360 px) lalu disimpan sebagai PNG agar ringan untuk sinkron.
export async function shrinkImage(file: File, max = 360): Promise<string> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) throw new Error('Pakai gambar PNG, JPG, atau WEBP.')
  if (file.size > 5_000_000) throw new Error('Gambar terlalu besar (maks 5 MB).')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url })
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/png')
  } finally { URL.revokeObjectURL(url) }
}
