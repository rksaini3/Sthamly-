// Sthamly AI web: kai tasveerein chunne par unhe ek collage (grid) mein jod kar ek tasveer banate hain.
// AI ek hi tasveer dekhta hai, isliye har tasveer par number likha hota hai (1, 2, 3...). Sawal mein "1 aur 2" likh sakte hain.
export const MAX_COLLAGE_IMAGES = 4;
const TILE = 512;
const GAP = 12;

export function gridFor(n: number): { cols: number; rows: number } {
  const count = Math.max(1, Math.min(n, MAX_COLLAGE_IMAGES));
  const cols = count <= 1 ? 1 : 2;
  const rows = Math.ceil(count / cols);
  return { cols, rows };
}

export async function collageFromImages(files: File[]): Promise<File> {
  const picked = files.slice(0, MAX_COLLAGE_IMAGES);
  const { cols, rows } = gridFor(picked.length);
  const width = cols * TILE + (cols + 1) * GAP;
  const height = rows * TILE + (rows + 1) * GAP;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("collage");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < picked.length; i++) {
    const file = picked[i];
    if (file === undefined) continue;
    const bitmap = await createImageBitmap(file);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = GAP + col * (TILE + GAP);
    const y = GAP + row * (TILE + GAP);
    // Tile mein "contain": tasveer poori dikhe, kat na jaye.
    const scale = Math.min(TILE / bitmap.width, TILE / bitmap.height);
    const w = bitmap.width * scale;
    const h = bitmap.height * scale;
    ctx.fillStyle = "#f2f2f5";
    ctx.fillRect(x, y, TILE, TILE);
    ctx.drawImage(bitmap, x + (TILE - w) / 2, y + (TILE - h) / 2, w, h);
    bitmap.close();

    // Number ka tag.
    ctx.fillStyle = "#14162e";
    ctx.beginPath();
    ctx.arc(x + 36, y + 36, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), x + 36, y + 36);
  }

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("collage"))), "image/jpeg", 0.9),
  );
  return new File([blob], "collage.jpg", { type: "image/jpeg" });
}
