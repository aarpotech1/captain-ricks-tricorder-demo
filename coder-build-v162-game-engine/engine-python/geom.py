"""Procedural geometry for the handheld Tricorder — real modeled meshes
built in pure Python (boxes, spheres, cylinders, tori with true normals
and UVs). No model files, no downloads: the SS Doober and her worlds are
built from these primitives at first run, an original AARPOTECH design.
"""

import math

from panda3d.core import (Geom, GeomNode, GeomTriangles, GeomVertexArrayFormat,
                          GeomVertexData, GeomVertexFormat, GeomVertexWriter,
                          NodePath)


def _finish(name, verts, normals, uvs, idx):
    fmt = GeomVertexFormat()
    arr = GeomVertexArrayFormat()
    arr.addColumn("vertex", 3, Geom.NTFloat32, Geom.CPoint)
    arr.addColumn("normal", 3, Geom.NTFloat32, Geom.CVector)
    arr.addColumn("texcoord", 2, Geom.NTFloat32, Geom.CTexcoord)
    fmt.addArray(arr)
    fmt = GeomVertexFormat.registerFormat(fmt)
    vdata = GeomVertexData(name, fmt, Geom.UHStatic)
    vdata.setNumRows(len(verts))
    vw = GeomVertexWriter(vdata, "vertex")
    nw = GeomVertexWriter(vdata, "normal")
    tw = GeomVertexWriter(vdata, "texcoord")
    for v, n, t in zip(verts, normals, uvs):
        vw.addData3(*v)
        nw.addData3(*n)
        tw.addData2(*t)
    tris = GeomTriangles(Geom.UHStatic)
    for i in idx:
        tris.addVertex(i)
    tris.closePrimitive()
    geom = Geom(vdata)
    geom.addPrimitive(tris)
    node = GeomNode(name)
    node.addGeom(geom)
    return NodePath(node)


def make_box(name, sx, sy, sz):
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    faces = [
        ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
        ((0, 0, -1), [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)]),
        ((1, 0, 0), [(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)]),
        ((-1, 0, 0), [(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)]),
        ((0, 1, 0), [(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)]),
        ((0, -1, 0), [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)]),
    ]
    verts, normals, uvs, idx = [], [], [], []
    for n, corners in faces:
        base = len(verts)
        for i, c in enumerate(corners):
            verts.append(c)
            normals.append(n)
            uvs.append((i % 2, (i // 2) % 2))
        idx += [base, base + 1, base + 2, base, base + 2, base + 3]
    return _finish(name, verts, normals, uvs, idx)


def make_sphere(name, radius, seg=40, rings=26):
    verts, normals, uvs, idx = [], [], [], []
    for r in range(rings + 1):
        phi = math.pi * r / rings
        y = math.cos(phi) * radius
        rr = math.sin(phi) * radius
        for s in range(seg + 1):
            th = math.tau * s / seg
            v = (math.cos(th) * rr, y, math.sin(th) * rr)
            verts.append(v)
            normals.append((v[0] / radius, v[1] / radius, v[2] / radius))
            uvs.append((s / seg, 1 - r / rings))
    for r in range(rings):
        for s in range(seg):
            a = r * (seg + 1) + s
            b = a + seg + 1
            idx += [a, b, a + 1, b, b + 1, a + 1]
    return _finish(name, verts, normals, uvs, idx)


def make_cylinder(name, radius, height, seg=28, capped=True):
    """Axis along Y, like the staged design's parts before they are turned."""
    verts, normals, uvs, idx = [], [], [], []
    hh = height / 2
    for s in range(seg + 1):
        th = math.tau * s / seg
        cx, cz = math.cos(th), math.sin(th)
        verts += [(cx * radius, -hh, cz * radius), (cx * radius, hh, cz * radius)]
        normals += [(cx, 0, cz), (cx, 0, cz)]
        uvs += [(s / seg, 0), (s / seg, 1)]
    for s in range(seg):
        a = s * 2
        idx += [a, a + 2, a + 1, a + 1, a + 2, a + 3]
    if capped:
        for sign, y in ((1, hh), (-1, -hh)):
            base = len(verts)
            verts.append((0, y, 0))
            normals.append((0, sign, 0))
            uvs.append((0.5, 0.5))
            ring0 = len(verts)
            for s in range(seg + 1):
                th = math.tau * s / seg
                verts.append((math.cos(th) * radius, y, math.sin(th) * radius))
                normals.append((0, sign, 0))
                uvs.append((0.5 + math.cos(th) / 2, 0.5 + math.sin(th) / 2))
            for s in range(seg):
                if sign > 0:
                    idx += [base, ring0 + s + 1, ring0 + s]
                else:
                    idx += [base, ring0 + s, ring0 + s + 1]
    return _finish(name, verts, normals, uvs, idx)


def make_torus(name, inner, outer, seg=44, sides=12):
    rc = (inner + outer) / 2
    rt = (outer - inner) / 2
    verts, normals, uvs, idx = [], [], [], []
    for s in range(seg + 1):
        th = math.tau * s / seg
        cx, cz = math.cos(th), math.sin(th)
        for q in range(sides + 1):
            ph = math.tau * q / sides
            lx = math.cos(ph) * rt
            ly = math.sin(ph) * rt
            v = (cx * (rc + lx), ly, cz * (rc + lx))
            n = (cx * math.cos(ph), math.sin(ph), cz * math.cos(ph))
            verts.append(v)
            normals.append(n)
            uvs.append((s / seg, q / sides))
    for s in range(seg):
        for q in range(sides):
            a = s * (sides + 1) + q
            b = a + sides + 1
            idx += [a, b, a + 1, b, b + 1, a + 1]
    return _finish(name, verts, normals, uvs, idx)
