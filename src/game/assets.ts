export interface SpriteDef {
  id: string;
  src: string;
  frames: number;
  columns: number;
  fps: number;
}

export const SPRITES: SpriteDef[] = [
  { id: "tanya", src: "/assets/characters/tanya.png", frames: 4, columns: 2, fps: 8 },
  { id: "ghost", src: "/assets/characters/sleepy-ghost.png", frames: 4, columns: 2, fps: 6 },
  { id: "boss", src: "/assets/characters/boss.png", frames: 4, columns: 2, fps: 4 },
  { id: "props", src: "/assets/obstacles/props.png", frames: 4, columns: 2, fps: 1 },
  { id: "pickups", src: "/assets/collectibles/pickups.png", frames: 4, columns: 2, fps: 1 },
  { id: "cloud", src: "/assets/obstacles/dream-cloud.png", frames: 4, columns: 2, fps: 8 },
];

export interface LoadedSprite {
  def: SpriteDef;
  image: HTMLImageElement | null;
}

export async function loadSprite(def: SpriteDef): Promise<LoadedSprite> {
  if (typeof Image === "undefined") return { def, image: null };
  try {
    const image = new Image();
    image.decoding = "async";
    const loaded = await new Promise<HTMLImageElement>((resolve, reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(def.src));
      image.src = def.src;
    });
    if (!loaded.naturalWidth) return { def, image: null };
    return { def, image: loaded };
  } catch {
    return { def, image: null };
  }
}

export async function loadAllSprites(): Promise<Map<string, LoadedSprite>> {
  const pairs = await Promise.all(SPRITES.map(async (def) => [def.id, await loadSprite(def)] as const));
  return new Map(pairs);
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  sprite: LoadedSprite | undefined,
  frame: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): boolean {
  const image = sprite?.image;
  if (!image || !image.naturalWidth || !sprite) return false;
  const cols = sprite.def.columns;
  const rows = Math.ceil(sprite.def.frames / cols);
  const fw = image.naturalWidth / cols;
  const fh = image.naturalHeight / rows;
  const index = ((frame % sprite.def.frames) + sprite.def.frames) % sprite.def.frames;
  const col = index % cols;
  const row = Math.floor(index / cols);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, col * fw, row * fh, fw, fh, dx, dy, dw, dh);
  return true;
}
