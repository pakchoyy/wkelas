// Angka tampilan format Indonesia: koma desimal (78,0), titik ribuan.
export const angkaID = (n: number, digits = 1) => n.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })
