(() => {
  if (window.Net) return;

  const { Stroke } = window;
  const images = new Map();

  function load(src) {
    if (!images.has(src)) {
      const image = new Image();
      image.src = src;
      images.set(src, image);
    }
    return images.get(src);
  }

  function draw(ctx, plate, net, stretch) {
    const image = load(net.image);
    if (!image.complete || !image.naturalWidth) return;
    const [left, top, right, bottom] = net.area;
    const box = Look.placeBox(Stroke.boxOn(plate, { left, top, right, bottom }));
    const width = box.right - box.left;
    ctx.save();
    ctx.translate(box.left + width / 2, box.top);
    ctx.scale(1 - stretch * 0.4, 1 + stretch);
    ctx.drawImage(image, -width / 2, 0, width, box.bottom - box.top);
    ctx.restore();
  }

  window.Net = { load, draw };
})();
