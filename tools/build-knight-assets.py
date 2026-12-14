#!/usr/bin/env python3
"""Dev-only: packs the premade CC0 models the Knight's Quest uses into JS files the app can load
from a plain file (no fetch: index.html forbids network loading).

For each pack it merges the chosen glTF models into one GLB (one named node per model, materials
shared by name), shrinks the textures with macOS `sips`, drops the maps the app doesn't use
(roughness/occlusion, tangents) and writes js/assets/knight-<pack>.js, which calls
QQ.knightAssets.add('<pack>', '<base64 GLB>').

The kits are Quaternius's Stylized Nature MegaKit, Medieval Village MegaKit and Fantasy Props
MegaKit ([Standard], CC0) and his animated horse (CC0, via poly.pizza). They are not kept in the
repo; download them, unzip each into its own folder, then run:

  python3 tools/build-knight-assets.py --nature DIR/glTF --village DIR/glTF --props DIR/glTF \
      --horse horse.glb --out js/assets
"""
import argparse
import base64
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile

# Which models each pack keeps (file names without .gltf).
PACKS = {
    "nature": [
        "CommonTree_1", "CommonTree_2", "CommonTree_3", "CommonTree_4", "CommonTree_5",
        "Pine_1", "Pine_2", "Pine_3", "Pine_4", "Pine_5",
        "TwistedTree_1", "TwistedTree_2", "TwistedTree_3",
        "DeadTree_1", "DeadTree_2", "DeadTree_3",
        "Bush_Common", "Bush_Common_Flowers", "Fern_1", "Clover_1", "Clover_2",
        "Flower_3_Group", "Flower_4_Group", "Flower_3_Single", "Flower_4_Single",
        "Grass_Common_Short", "Grass_Common_Tall", "Grass_Wispy_Short", "Grass_Wispy_Tall",
        "Mushroom_Common", "Plant_1", "Plant_1_Big", "Plant_7", "Plant_7_Big",
        "Pebble_Round_1", "Pebble_Round_2", "Pebble_Round_3", "Pebble_Round_4", "Pebble_Round_5",
        "Pebble_Square_1", "Pebble_Square_2", "Pebble_Square_3",
        "Rock_Medium_1", "Rock_Medium_2", "Rock_Medium_3",
        "RockPath_Round_Small_1", "RockPath_Round_Small_2", "RockPath_Round_Small_3",
        "RockPath_Round_Thin", "RockPath_Square_Thin",
    ],
    "village": [
        "Wall_UnevenBrick_Straight", "Wall_UnevenBrick_Window_Thin_Round", "Wall_UnevenBrick_Door_Round",
        "Wall_Plaster_Straight", "Wall_Plaster_WoodGrid", "Wall_Plaster_Window_Wide_Round",
        "Wall_Plaster_Door_Round", "Wall_Plaster_Straight_Base",
        "Corner_Exterior_Brick", "Corner_Exterior_Wood",
        "Roof_RoundTiles_4x4", "Roof_RoundTiles_4x6", "Roof_RoundTiles_6x6", "Roof_Tower_RoundTiles",
        "Door_1_Round", "Door_4_Round", "DoorFrame_Round_Brick",
        "Window_Thin_Round1", "Window_Wide_Round1", "WindowShutters_Wide_Round_Open",
        "Prop_Vine1", "Prop_Vine2", "Prop_Vine4", "Prop_Vine5", "Prop_Vine6",
        "Prop_WoodenFence_Single", "Prop_WoodenFence_Extension1",
        "Prop_Wagon", "Prop_Crate", "Prop_Chimney", "Floor_UnevenBrick", "Floor_Brick",
    ],
    "props": [
        "Barrel", "Barrel_Apples", "FarmCrate_Apple", "FarmCrate_Carrot", "FarmCrate_Empty", "Crate_Wooden",
        "Stall_Empty", "Stall_Cart_Empty", "Banner_1", "Banner_1_Cloth", "Banner_2", "Banner_2_Cloth",
        "Bench", "Table_Large", "Stool", "Bucket_Wooden_1", "Bucket_Metal", "Lantern_Wall", "Torch_Metal",
        "Cauldron", "Chest_Wood", "Vase_2", "Vase_4", "Pot_1", "Bag", "Pouch_Large", "Rope_1", "Mug",
        "Workbench", "Anvil", "Carrot",
    ],
}
COLOUR_MAX, NORMAL_MAX = 1024, 512
HORSE_ANIMS = None   # None = keep every animation

COMP = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}
NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
KEEP_ATTRS = ("POSITION", "NORMAL", "TEXCOORD_0")   # COLOR_0 in these kits is engine data (wind/AO masks), not colour
ALPHA_WORDS = ("Leaves", "Leaf", "Grass", "Flower", "Vine", "Plant", "Fern", "Clover")   # the only see-through materials
SMALL_TEXTURES = ("Leaves", "Flowers")    # used only by small plants: half size is plenty


def load_gltf(path):
    g = json.load(open(path))
    base = os.path.dirname(path)
    bufs = []
    for b in g.get("buffers", []):
        uri = b["uri"]
        if uri.startswith("data:"):
            bufs.append(base64.b64decode(uri.split(",", 1)[1]))
        else:
            bufs.append(open(os.path.join(base, uri), "rb").read())
    return g, bufs, base


def read_accessor(g, bufs, ai):
    a = g["accessors"][ai]
    if "sparse" in a:
        sys.exit("sparse accessors not supported")
    fmt, size = COMP[a["componentType"]]
    n = NCOMP[a["type"]]
    bv = g["bufferViews"][a["bufferView"]]
    data = bufs[bv["buffer"]]
    start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = bv.get("byteStride") or size * n
    out = bytearray()
    for i in range(a["count"]):
        o = start + i * stride
        out += data[o:o + size * n]
    return a, bytes(out)


class Builder:
    def __init__(self, workdir):
        self.j = {"asset": {"version": "2.0", "generator": "quiet-quest build-knight-assets"},
                  "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "materials": [],
                  "textures": [], "images": [], "samplers": [{"magFilter": 9729, "minFilter": 9987,
                                                              "wrapS": 10497, "wrapT": 10497}],
                  "accessors": [], "bufferViews": [], "buffers": [{"byteLength": 0}],
                  "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"]}
        self.bin = bytearray()
        self.mat_by_name = {}
        self.tex_by_key = {}
        self.workdir = workdir

    def view(self, data, target=None, stride=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        bv = {"buffer": 0, "byteOffset": len(self.bin), "byteLength": len(data)}
        if target:
            bv["target"] = target
        if stride:
            bv["byteStride"] = stride
        self.bin += data
        self.j["bufferViews"].append(bv)
        return len(self.j["bufferViews"]) - 1

    def accessor(self, a, data, target):
        na = {k: a[k] for k in ("componentType", "count", "type", "normalized", "min", "max") if k in a}
        na["bufferView"] = self.view(data, target)
        self.j["accessors"].append(na)
        return len(self.j["accessors"]) - 1

    def image(self, src_path, kind, alpha):
        key = (src_path, kind)
        if key in self.tex_by_key:
            return self.tex_by_key[key]
        name = os.path.splitext(os.path.basename(src_path))[0]
        limit = NORMAL_MAX if kind == "normal" else COLOUR_MAX
        if kind == "color" and name in SMALL_TEXTURES:
            limit = COLOUR_MAX // 2
        if alpha:
            out = os.path.join(self.workdir, name + "_" + kind + ".png")
            cmd = ["sips", "-Z", str(limit), src_path, "--out", out]
            mime = "image/png"
        else:
            out = os.path.join(self.workdir, name + "_" + kind + ".jpg")
            cmd = ["sips", "-Z", str(limit), "-s", "format", "jpeg", "-s", "formatOptions", "82", src_path, "--out", out]
            mime = "image/jpeg"
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        data = open(out, "rb").read()
        self.j["images"].append({"name": name, "mimeType": mime, "bufferView": self.view(data)})
        self.j["textures"].append({"sampler": 0, "source": len(self.j["images"]) - 1})
        ti = len(self.j["textures"]) - 1
        self.tex_by_key[key] = ti
        return ti

    def material(self, g, base, mi):
        m = g["materials"][mi]
        name = m.get("name", "mat%d" % mi)
        if name in self.mat_by_name:
            return self.mat_by_name[name]
        pbr = m.get("pbrMetallicRoughness", {})
        alpha = m.get("alphaMode", "OPAQUE") != "OPAQUE" and any(w in name for w in ALPHA_WORDS)
        nm = {"name": name, "pbrMetallicRoughness": {
            "baseColorFactor": pbr.get("baseColorFactor", [1, 1, 1, 1]),
            "metallicFactor": min(pbr.get("metallicFactor", 0.0), 0.6),
            "roughnessFactor": max(pbr.get("roughnessFactor", 0.85), 0.55)}}
        for k in ("alphaCutoff", "doubleSided", "emissiveFactor"):
            if k in m:
                nm[k] = m[k]
        if alpha:
            nm["alphaMode"] = m["alphaMode"]

        def tex_path(info):
            t = g["textures"][info["index"]]
            img = g["images"][t["source"]]
            return os.path.join(base, img["uri"])
        if "baseColorTexture" in pbr:
            nm["pbrMetallicRoughness"]["baseColorTexture"] = {"index": self.image(tex_path(pbr["baseColorTexture"]), "color", alpha)}
        if "normalTexture" in m:
            nm["normalTexture"] = {"index": self.image(tex_path(m["normalTexture"]), "normal", False)}
        self.j["materials"].append(nm)
        self.mat_by_name[name] = len(self.j["materials"]) - 1
        return self.mat_by_name[name]

    # Positions become 16-bit (normalized, with the mesh's offset and one uniform scale moved onto a
    # node so normals stay right), normals 8-bit; texture coordinates stay full precision.
    def mesh(self, g, bufs, base, mi):
        src = g["meshes"][mi]
        pos = []
        for p in src["primitives"]:
            a, data = read_accessor(g, bufs, p["attributes"]["POSITION"])
            pos.append(struct.unpack("<%df" % (a["count"] * 3), data))
        lo = [min(min(v[i::3]) for v in pos) for i in range(3)]
        hi = [max(max(v[i::3]) for v in pos) for i in range(3)]
        centre = [(lo[i] + hi[i]) / 2 for i in range(3)]
        half = max(max((hi[i] - lo[i]) / 2 for i in range(3)), 1e-6)
        prims = []
        for p, pv in zip(src["primitives"], pos):
            if p.get("mode", 4) != 4:
                sys.exit("only triangle lists supported")
            n = len(pv) // 3
            q = [max(-32767, min(32767, round((pv[k] - centre[k % 3]) / half * 32767))) for k in range(len(pv))]
            qdata = bytearray()
            for i in range(n):
                qdata += struct.pack("<hhhh", q[i * 3], q[i * 3 + 1], q[i * 3 + 2], 0)
            attrs = {"POSITION": self.accessor_raw(5122, n, "VEC3", True, qdata, 8,
                                                   [min(q[i::3]) for i in range(3)], [max(q[i::3]) for i in range(3)])}
            if "NORMAL" in p["attributes"]:
                a, data = read_accessor(g, bufs, p["attributes"]["NORMAL"])
                nv = struct.unpack("<%df" % (n * 3), data)
                ndata = bytearray()
                for i in range(n):
                    ndata += struct.pack("<bbbb", *[max(-127, min(127, round(nv[i * 3 + k] * 127))) for k in range(3)], 0)
                attrs["NORMAL"] = self.accessor_raw(5120, n, "VEC3", True, ndata, 4)
            if "TEXCOORD_0" in p["attributes"]:
                a, data = read_accessor(g, bufs, p["attributes"]["TEXCOORD_0"])
                attrs["TEXCOORD_0"] = self.accessor(a, data, 34962)
            np = {"attributes": attrs}
            if "indices" in p:
                a, data = read_accessor(g, bufs, p["indices"])
                np["indices"] = self.accessor(a, data, 34963)
            if "material" in p:
                np["material"] = self.material(g, base, p["material"])
            prims.append(np)
        self.j["meshes"].append({"name": src.get("name", ""), "primitives": prims})
        return len(self.j["meshes"]) - 1, centre, half

    def accessor_raw(self, ctype, count, typ, normalized, data, stride, mn=None, mx=None):
        a = {"componentType": ctype, "count": count, "type": typ, "normalized": normalized,
             "bufferView": self.view(bytes(data), 34962, stride)}
        if mn is not None:
            a["min"], a["max"] = mn, mx
        self.j["accessors"].append(a)
        return len(self.j["accessors"]) - 1

    def node(self, g, bufs, base, ni):
        src = g["nodes"][ni]
        n = {k: src[k] for k in ("name", "translation", "rotation", "scale", "matrix") if k in src}
        kids = [self.node(g, bufs, base, c) for c in src.get("children", [])]
        if "mesh" in src:
            mi, centre, half = self.mesh(g, bufs, base, src["mesh"])
            self.j["nodes"].append({"name": n.get("name", "") + "_q", "mesh": mi, "translation": centre, "scale": [half, half, half]})
            kids.append(len(self.j["nodes"]) - 1)
        if kids:
            n["children"] = kids
        self.j["nodes"].append(n)
        return len(self.j["nodes"]) - 1

    def add_model(self, path, model_name):
        g, bufs, base = load_gltf(path)
        scene = g["scenes"][g.get("scene", 0)]
        kids = [self.node(g, bufs, base, ni) for ni in scene["nodes"]]
        self.j["nodes"].append({"name": model_name, "children": kids})
        self.j["scenes"][0]["nodes"].append(len(self.j["nodes"]) - 1)

    def glb(self):
        for k in ("textures", "images", "materials"):
            if not self.j[k]:
                del self.j[k]
        if "textures" not in self.j:
            del self.j["samplers"]
        while len(self.bin) % 4:
            self.bin.append(0)
        self.j["buffers"][0]["byteLength"] = len(self.bin)
        js = json.dumps(self.j, separators=(",", ":")).encode()
        js += b" " * ((4 - len(js) % 4) % 4)
        total = 12 + 8 + len(js) + 8 + len(self.bin)
        return (struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js
                + struct.pack("<II", len(self.bin), 0x004E4942) + bytes(self.bin))


def write_js(out_dir, pack, glb):
    b64 = base64.b64encode(glb).decode()
    path = os.path.join(out_dir, "knight-" + pack + ".js")
    with open(path, "w") as f:
        f.write("// Generated by tools/build-knight-assets.py from Quaternius's CC0 models. Do not edit.\n")
        f.write("(globalThis.QQ = globalThis.QQ || {}).knightAssets.add('" + pack + "', '" + b64 + "');\n")
    return path, os.path.getsize(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--nature", required=True)
    ap.add_argument("--village", required=True)
    ap.add_argument("--props", required=True)
    ap.add_argument("--horse", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    total = 0
    work = tempfile.mkdtemp(prefix="knight-assets-")
    try:
        for pack in ("nature", "village", "props"):
            folder = getattr(args, pack)
            b = Builder(work)
            for name in PACKS[pack]:
                p = os.path.join(folder, name + ".gltf")
                if not os.path.exists(p):
                    sys.exit("missing model " + p)
                b.add_model(p, name)
            path, size = write_js(args.out, pack, b.glb())
            total += size
            print("%-8s %3d models %3d textures %7.2f MB  %s" % (pack, len(PACKS[pack]), len(b.j.get("textures", [])), size / 1e6, path))
        path, size = write_js(args.out, "horse", open(args.horse, "rb").read())
        total += size
        print("%-8s %7.2f MB  %s" % ("horse", size / 1e6, path))
        print("total %.2f MB" % (total / 1e6))
    finally:
        shutil.rmtree(work)


if __name__ == "__main__":
    main()
