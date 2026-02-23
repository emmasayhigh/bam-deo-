export const drawIsometricBox = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  depth: number,
  height: number,
  colorTop: string,
  colorLeft: string,
  colorRight: string
) => {
  // Top face
  ctx.fillStyle = colorTop;
  ctx.beginPath();
  ctx.moveTo(x, y - height);
  ctx.lineTo(x + width, y - height - width * 0.5);
  ctx.lineTo(x + width - depth, y - height - (width + depth) * 0.5);
  ctx.lineTo(x - depth, y - height - depth * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left face
  ctx.fillStyle = colorLeft;
  ctx.beginPath();
  ctx.moveTo(x, y - height);
  ctx.lineTo(x - depth, y - height - depth * 0.5);
  ctx.lineTo(x - depth, y - depth * 0.5);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right face
  ctx.fillStyle = colorRight;
  ctx.beginPath();
  ctx.moveTo(x, y - height);
  ctx.lineTo(x + width, y - height - width * 0.5);
  ctx.lineTo(x + width, y - width * 0.5);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
};

export const drawIsometricCylinder = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  height: number,
  colorTop: string,
  colorSide: string
) => {
  // Side
  ctx.fillStyle = colorSide;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.5, 0, 0, Math.PI);
  ctx.lineTo(x - radius, y - height);
  ctx.ellipse(x, y - height, radius, radius * 0.5, 0, Math.PI, 0, true);
  ctx.lineTo(x + radius, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top
  ctx.fillStyle = colorTop;
  ctx.beginPath();
  ctx.ellipse(x, y - height, radius, radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
};
