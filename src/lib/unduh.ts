// Satu jalan untuk mengunduh berkas buatan aplikasi.
export function unduhBlob(isi: Blob, namaBerkas: string) {
  const url = URL.createObjectURL(isi)
  const a = document.createElement('a')
  a.href = url
  a.download = namaBerkas
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
