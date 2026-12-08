#!/usr/bin/env python3
"""Generador de códigos QR mínimo (modo byte, versiones 1–6), sin dependencias.

Sigue la norma ISO/IEC 18004 (misma estructura que la librería de referencia «qrcodegen» de Nayuki).
Uso: from qr import qr_svg; svg = qr_svg("https://…", ecl="M")
"""

ECL_FORMAT = {"L": 1, "M": 0, "Q": 3, "H": 2}
ECC_PER_BLOCK = {  # índice = versión
    "L": [-1, 7, 10, 15, 20, 26, 18], "M": [-1, 10, 16, 26, 18, 24, 16],
    "Q": [-1, 13, 22, 18, 26, 18, 24], "H": [-1, 17, 28, 22, 16, 22, 28]}
NUM_BLOCKS = {
    "L": [-1, 1, 1, 1, 1, 1, 2], "M": [-1, 1, 1, 1, 2, 2, 4],
    "Q": [-1, 1, 1, 2, 2, 4, 4], "H": [-1, 1, 1, 2, 4, 4, 4]}


def raw_modules(v):
    r = (16 * v + 128) * v + 64
    if v >= 2:
        n = v // 7 + 2
        r -= (25 * n - 10) * n - 55
    return r


def data_codewords(v, ecl):
    return raw_modules(v) // 8 - ECC_PER_BLOCK[ecl][v] * NUM_BLOCKS[ecl][v]


def gf_mul(x, y):
    z = 0
    for i in range(7, -1, -1):
        z = (z << 1) ^ ((z >> 7) * 0x11D)
        z ^= ((y >> i) & 1) * x
    return z


def rs_divisor(degree):
    res = [0] * (degree - 1) + [1]
    root = 1
    for _ in range(degree):
        for j in range(len(res)):
            res[j] = gf_mul(res[j], root)
            if j + 1 < len(res):
                res[j] ^= res[j + 1]
        root = gf_mul(root, 0x02)
    return res


def rs_remainder(data, div):
    res = [0] * len(div)
    for b in data:
        f = b ^ res.pop(0)
        res.append(0)
        for i, c in enumerate(div):
            res[i] ^= gf_mul(c, f)
    return res


def format_bits(ecl, mask):
    data = ECL_FORMAT[ecl] << 3 | mask
    rem = data
    for _ in range(10):
        rem = (rem << 1) ^ ((rem >> 9) * 0x537)
    return (data << 10 | rem) ^ 0x5412


def align_positions(v):
    if v == 1:
        return []
    n = v // 7 + 2
    size = v * 4 + 17
    step = (v * 8 + n * 3 + 5) // (n * 4 - 4) * 2
    res = [size - 7 - i * step for i in range(n - 1)]
    return [6] + res[::-1]


MASKS = [lambda x, y: (x + y) % 2 == 0, lambda x, y: y % 2 == 0, lambda x, y: x % 3 == 0, lambda x, y: (x + y) % 3 == 0,
         lambda x, y: (x // 3 + y // 2) % 2 == 0, lambda x, y: x * y % 2 + x * y % 3 == 0,
         lambda x, y: (x * y % 2 + x * y % 3) % 2 == 0, lambda x, y: ((x + y) % 2 + x * y % 3) % 2 == 0]


class QR:
    def __init__(self, text, ecl="M"):
        data = text.encode("utf-8")
        for v in range(1, 7):
            if len(data) + 2 <= data_codewords(v, ecl):   # 4 bits modo + 8 bits longitud (+ terminador)
                break
        else:
            raise ValueError("Texto demasiado largo para este generador")
        self.v, self.ecl, self.size = v, ecl, v * 4 + 17
        n = self.size
        self.m = [[False] * n for _ in range(n)]
        self.fn = [[False] * n for _ in range(n)]
        self._function_patterns()
        self._draw_codewords(self._codewords(data))
        best, bestp = 0, None
        for k in range(8):
            self._mask(k)
            self._format(k)
            p = self._penalty()
            if bestp is None or p < bestp:
                best, bestp = k, p
            self._mask(k)
        self.mask = best
        self._mask(best)
        self._format(best)

    def _set(self, x, y, dark):
        self.m[y][x] = dark
        self.fn[y][x] = True

    def _function_patterns(self):
        n = self.size
        for i in range(n):
            self._set(6, i, i % 2 == 0)
            self._set(i, 6, i % 2 == 0)
        for cx, cy in ((3, 3), (n - 4, 3), (3, n - 4)):
            for dy in range(-4, 5):
                for dx in range(-4, 5):
                    x, y = cx + dx, cy + dy
                    if 0 <= x < n and 0 <= y < n:
                        self._set(x, y, max(abs(dx), abs(dy)) not in (2, 4))
        pos = align_positions(self.v)
        last = len(pos) - 1
        for i, ax in enumerate(pos):
            for j, ay in enumerate(pos):
                if (i, j) in ((0, 0), (0, last), (last, 0)):
                    continue
                for dy in range(-2, 3):
                    for dx in range(-2, 3):
                        self._set(ax + dx, ay + dy, max(abs(dx), abs(dy)) != 1)
        self._format(0)

    def _format(self, mask):
        b = format_bits(self.ecl, mask)
        bit = lambda i: (b >> i) & 1 == 1
        n = self.size
        for i in range(6):
            self._set(8, i, bit(i))
        self._set(8, 7, bit(6))
        self._set(8, 8, bit(7))
        self._set(7, 8, bit(8))
        for i in range(9, 15):
            self._set(14 - i, 8, bit(i))
        for i in range(8):
            self._set(n - 1 - i, 8, bit(i))
        for i in range(8, 15):
            self._set(8, n - 15 + i, bit(i))
        self._set(8, n - 8, True)

    def _codewords(self, data):
        v, ecl = self.v, self.ecl
        cap = data_codewords(v, ecl)
        bits = [0, 1, 0, 0] + [(len(data) >> i) & 1 for i in range(7, -1, -1)]
        for byte in data:
            bits += [(byte >> i) & 1 for i in range(7, -1, -1)]
        bits += [0] * min(4, cap * 8 - len(bits))
        bits += [0] * (-len(bits) % 8)
        cw = [int("".join(map(str, bits[i:i + 8])), 2) for i in range(0, len(bits), 8)]
        pad = 0xEC
        while len(cw) < cap:
            cw.append(pad)
            pad ^= 0xEC ^ 0x11
        nb, eccl = NUM_BLOCKS[ecl][v], ECC_PER_BLOCK[ecl][v]
        raw = raw_modules(v) // 8
        nshort, shortlen = nb - raw % nb, raw // nb
        div = rs_divisor(eccl)
        blocks, k = [], 0
        for i in range(nb):
            dat = cw[k:k + shortlen - eccl + (0 if i < nshort else 1)]
            k += len(dat)
            ecc = rs_remainder(dat, div)
            if i < nshort:
                dat = dat + [0]
            blocks.append(dat + ecc)
        out = []
        for i in range(len(blocks[0])):
            for j, blk in enumerate(blocks):
                if i != shortlen - eccl or j >= nshort:
                    out.append(blk[i])
        return out

    def _draw_codewords(self, cw):
        n, i = self.size, 0
        right = n - 1
        while right >= 1:
            if right == 6:
                right = 5
            for vert in range(n):
                for j in range(2):
                    x = right - j
                    up = ((right + 1) & 2) == 0
                    y = n - 1 - vert if up else vert
                    if not self.fn[y][x] and i < len(cw) * 8:
                        self.m[y][x] = (cw[i >> 3] >> (7 - (i & 7))) & 1 == 1
                        i += 1
            right -= 2

    def _mask(self, k):
        f = MASKS[k]
        for y in range(self.size):
            for x in range(self.size):
                if not self.fn[y][x] and f(x, y):
                    self.m[y][x] = not self.m[y][x]

    def _penalty(self):
        n, m, p = self.size, self.m, 0
        for lines in (m, [list(c) for c in zip(*m)]):
            for row in lines:
                run, prev = 0, None
                for c in row:
                    if c == prev:
                        run += 1
                    else:
                        if run >= 5:
                            p += run - 2
                        run, prev = 1, c
                if run >= 5:
                    p += run - 2
        for y in range(n - 1):
            for x in range(n - 1):
                if m[y][x] == m[y][x + 1] == m[y + 1][x] == m[y + 1][x + 1]:
                    p += 3
        dark = sum(sum(r) for r in m)
        p += abs(dark * 20 - n * n * 10) // (n * n) * 10
        return p


def qr_svg(text, ecl="M", dark="#0b0b0e", quiet=4):
    q = QR(text, ecl)
    n = q.size + quiet * 2
    path = "".join(f"M{x + quiet},{y + quiet}h1v1h-1z" for y in range(q.size) for x in range(q.size) if q.m[y][x])
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">'
            f'<rect width="{n}" height="{n}" fill="#fff"/><path d="{path}" fill="{dark}"/></svg>')
