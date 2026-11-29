/** Return a frame inside the work area, or null if no meaningful change is needed. */
export function fitWindow(rect, area, canResize) {
    if (![rect.x, rect.y, rect.width, rect.height,
        area.x, area.y, area.width, area.height].every(Number.isFinite) ||
        rect.width <= 0 || rect.height <= 0 ||
        area.width <= 0 || area.height <= 0)
        return null;

    const width = canResize && rect.width > area.width
        ? Math.max(1, area.width - 24)
        : rect.width;
    const height = canResize && rect.height > area.height
        ? Math.max(1, area.height - 24)
        : rect.height;
    const right = area.x + area.width;
    const bottom = area.y + area.height;

    const x = rect.x >= right || rect.x + rect.width <= area.x
        ? area.x + Math.floor((area.width - width) / 2)
        : Math.max(area.x, Math.min(rect.x, right - width));
    const y = rect.y >= bottom || rect.y + rect.height <= area.y
        ? area.y + Math.floor((area.height - height) / 2)
        : Math.max(area.y, Math.min(rect.y, bottom - height));

    // A few pixels of shadow or client decoration are harmless.
    const targetX = Math.abs(x - rect.x) > 12 ? x : rect.x;
    const targetY = Math.abs(y - rect.y) > 12 ? y : rect.y;
    if (targetX === rect.x && targetY === rect.y &&
        width === rect.width && height === rect.height)
        return null;

    return {x: targetX, y: targetY, width, height};
}
