# -*- coding: utf-8 -*-
"""
Circle detection adapted from Image2CAD (Aditya Intwala, Apache-2.0):
  contour RANSAC + least-squares fit + circumference pixel support check.
"""

from __future__ import annotations

import math

import cv2
import numpy as np
from scipy import optimize


def fit_circle_lsq(x_pts, y_pts):
    x_m = float(np.mean(x_pts))
    y_m = float(np.mean(y_pts))

    def calc_r(xc, yc):
        return np.sqrt((x_pts - xc) ** 2 + (y_pts - yc) ** 2)

    def f_2(c):
        ri = calc_r(*c)
        return ri - ri.mean()

    center, _ier = optimize.leastsq(f_2, (x_m, y_m))
    xc, yc = center
    ri = calc_r(xc, yc)
    return (float(xc), float(yc)), float(ri.mean())


def fit_circle_3pt(x, y):
    """Exact circle through 3 points; returns (cx,cy), r or None."""
    try:
        (center, radius) = fit_circle_lsq(np.array(x, dtype=float), np.array(y, dtype=float))
        return center, radius
    except Exception:
        return None


def ransac_circle_from_contour(
    contour,
    img_w: int,
    img_h: int,
    eps: float = 3.0,
    ransac_threshold: float = 0.05,
    n_iter: int = 80,
    lower_radius: float = 6.0,
    upper_radius: float = 800.0,
):
    pts = contour.reshape(-1, 2)
    if len(pts) < 8:
        return None
    x = pts[:, 0].astype(np.float64)
    y = pts[:, 1].astype(np.float64)

    fit = []
    n = len(x)
    for _ in range(n_iter):
        idx = np.random.permutation(n)[:3]
        X = [x[idx[0]], x[idx[1]], x[idx[2]]]
        Y = [y[idx[0]], y[idx[1]], y[idx[2]]]
        try:
            center, radius = fit_circle_lsq(np.array(X), np.array(Y))
        except Exception:
            continue
        if not (lower_radius < radius < upper_radius):
            continue
        if not (0 <= center[0] < img_w and 0 <= center[1] < img_h):
            continue
        dist = np.sqrt((x - center[0]) ** 2 + (y - center[1]) ** 2)
        in_circle = np.where(np.abs(dist - radius) < eps)[0]
        in_pts = len(in_circle)
        min_in = ransac_threshold * 4 * np.pi * radius * eps
        if in_pts < min_in or in_pts < 8:
            continue
        xpt = x[in_circle]
        ypt = y[in_circle]
        try:
            center, radius = fit_circle_lsq(xpt, ypt)
        except Exception:
            continue
        fit.append((center, radius, in_pts))

    if not fit:
        return None
    fit.sort(key=lambda t: t[2], reverse=True)
    center, radius, _ = fit[0]
    return int(round(center[0])), int(round(center[1])), int(round(radius))


def circle_scanner(center, radius):
    """Bresenham-like circumference sample points (from Image2CAD)."""
    switch = 3 - (2 * radius)
    points = set()
    x = 0
    y = radius
    cx, cy = center
    while x <= y:
        points.add((x + cx, -y + cy))
        points.add((y + cx, -x + cy))
        points.add((y + cx, x + cy))
        points.add((x + cx, y + cy))
        points.add((-x + cx, y + cy))
        points.add((-y + cx, x + cy))
        points.add((-y + cx, -x + cy))
        points.add((-x + cx, -y + cy))
        if switch < 0:
            switch = switch + (4 * x) + 6
        else:
            switch = switch + (4 * (x - y)) + 10
            y = y - 1
        x = x + 1
    return points


def pixel_near_ink(thresh_bin_inv_black_ink: np.ndarray, x: int, y: int, scan: int = 2) -> bool:
    """thresh: ink=0 (black), bg=255 — matches Image2CAD OTSU BINARY (not INV)."""
    h, w = thresh_bin_inv_black_ink.shape[:2]
    for i in range(-scan, scan + 1):
        for j in range(-scan, scan + 1):
            xx, yy = x + j, y + i
            if 0 <= xx < w and 0 <= yy < h and thresh_bin_inv_black_ink[yy, xx] == 0:
                return True
    return False


def unique_circles_by_support(circles, thresh_img, min_percent: float = 50.0):
    """Keep circles whose circumference has enough ink pixels (Image2CAD UniqueCircles)."""
    h, w = thresh_img.shape[:2]
    out = []
    for cx, cy, r in circles:
        if r < 4:
            continue
        points = circle_scanner((int(cx), int(cy)), int(r))
        total = len(points)
        if total == 0:
            continue
        nonzero = 0
        for px, py in points:
            if 2 <= px < (w - 2) and 2 <= py < (h - 2):
                if pixel_near_ink(thresh_img, int(px), int(py)):
                    nonzero += 1
        percent = (100.0 * nonzero) / total
        if percent > min_percent:
            out.append((int(cx), int(cy), int(r)))
    return out


def nms_circles(circles, thresh_px: int = 5):
    """Deduplicate near-identical circles (Image2CAD circleFiltering simplified)."""
    required = []
    for c1 in circles:
        c1 = (int(c1[0]), int(c1[1]), int(c1[2]))
        dup = False
        for j in required:
            if (
                abs(j[0] - c1[0]) < thresh_px
                and abs(j[1] - c1[1]) < thresh_px
                and abs(j[2] - c1[2]) < thresh_px
            ):
                dup = True
                break
        if not dup:
            required.append(c1)
    return required


def detect_circles_i2c(bgr_img: np.ndarray, min_r: float = 6.0, max_r: float | None = None):
    """
    Image2CAD-style circle detect.
    Returns list of dict {type,cx,cy,r}.
    """
    h, w = bgr_img.shape[:2]
    if max_r is None:
        max_r = 0.55 * min(h, w)

    gray = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2GRAY)
    # Image2CAD: THRESH_BINARY | OTSU → ink dark (0), bg white (255)
    _ret, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
    # contours on inverted (ink white)
    _ret2, thresh_inv = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    contours, _ = cv2.findContours(thresh_inv, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)

    detected = []
    # Prefer longer contours (real circles) — skip noisy scraps
    contours = sorted(contours, key=lambda c: cv2.arcLength(c, False), reverse=True)
    for c in contours[:80]:  # cap for speed
        if len(c) < 16:
            continue
        peri = cv2.arcLength(c, False)
        if peri < 40:
            continue
        x, y, bw, bh = cv2.boundingRect(c)
        if bw < 8 or bh < 8:
            continue
        aspect = max(bw, bh) / float(min(bw, bh))
        # Circles have ~square bbox; reject long thin / boxy outliers early
        if aspect > 1.55:
            continue
        # Reject clear rectangles (4-gon approx)
        approx = cv2.approxPolyDP(c, 0.04 * peri, True)
        if len(approx) == 4 and aspect < 1.4:
            continue
        n_iter = 40 if peri < 300 else (70 if peri < 800 else 100)
        fit = ransac_circle_from_contour(
            c,
            w,
            h,
            lower_radius=min_r,
            upper_radius=float(max_r),
            n_iter=n_iter,
            ransac_threshold=0.06,
            eps=2.5,
        )
        if fit is None:
            continue
        cx, cy, r = fit
        if min_r <= r <= max_r and 0 <= cx < w and 0 <= cy < h:
            detected.append((cx, cy, r))

    supported = unique_circles_by_support(detected, thresh, min_percent=62.0)
    unique = nms_circles(supported, thresh_px=8)
    # Prefer larger circles when nested noise remains
    unique = sorted(unique, key=lambda c: c[2], reverse=True)
    pruned = []
    for c in unique:
        # drop tiny circles that sit near a much larger circle's rim (noise)
        if any(
            abs(math.hypot(c[0] - p[0], c[1] - p[1]) - p[2]) < max(10, 0.08 * p[2])
            and c[2] < 0.25 * p[2]
            for p in pruned
        ):
            continue
        pruned.append(c)
    return [{"type": "CIRCLE", "cx": c[0], "cy": c[1], "r": c[2]} for c in pruned]
