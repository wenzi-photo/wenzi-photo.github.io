#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
按选片编号，从电脑源照片文件夹里把对应原图挑出来，复制到输出文件夹。

用法（Mac 终端，python3 自带）：
  python3 match_source.py 选片汇总.csv /Users/mow/Photos/2026-12-01婚礼
  python3 match_source.py 清单.txt /Users/mow/Photos/婚礼 -o 精修待修

清单支持两种：
  1) 后台导出的 CSV（第 5 列为编号，分号分隔）
  2) 纯编号文本（每行一个，或用逗号 / 顿号 / 分号隔开）

编号按“文件名主名”匹配，例如编号 DSC_0001 对应 DSC_0001.jpg / DSC_0001.CR3 等。
"""

import sys
import os
import csv
import shutil
import argparse

# 识别的源文件扩展名（照片 + 视频）
EXTS = {
    ".jpg", ".jpeg", ".png", ".heic", ".heif", ".raw",
    ".cr2", ".cr3", ".nef", ".arw", ".dng", ".tif", ".tiff",
    ".mp4", ".mov", ".avi", ".m4v"
}


def read_picks(path):
    """从 CSV 或 TXT 读出编号列表（去重、保序）。"""
    picks = []
    if path.lower().endswith(".csv"):
        with open(path, encoding="utf-8-sig") as f:
            rows = list(csv.reader(f))
        for row in rows[1:]:  # 跳过表头
            if len(row) >= 5 and row[4].strip():
                cell = row[4].replace("，", ";").replace("、", ";")
                picks += [x.strip() for x in cell.split(";") if x.strip()]
    else:
        with open(path, encoding="utf-8") as f:
            text = f.read()
        for sep in [",", "，", "、", ";", "\t"]:
            text = text.replace(sep, "\n")
        picks = [x.strip() for x in text.split("\n") if x.strip()]

    seen, out = set(), []
    for p in picks:
        if p not in seen:
            seen.add(p)
            out.append(p)
    return out


def main():
    ap = argparse.ArgumentParser(description="按编号匹配并复制源照片")
    ap.add_argument("manifest", help="选片清单 CSV 或编号 TXT")
    ap.add_argument("source_dir", help="电脑上源照片所在文件夹")
    ap.add_argument("-o", "--out", default="选片_导出", help="输出文件夹（默认：选片_导出）")
    args = ap.parse_args()

    if not os.path.isdir(args.source_dir):
        print("源文件夹不存在：" + args.source_dir)
        sys.exit(1)

    picks = read_picks(args.manifest)
    if not picks:
        print("清单里没有读到编号，请检查文件格式。")
        sys.exit(1)

    # 主名 -> 源文件完整路径
    name_map = {}
    for root, _, files in os.walk(args.source_dir):
        for fn in files:
            ext = os.path.splitext(fn)[1].lower()
            if ext in EXTS:
                base = os.path.splitext(fn)[0]
                name_map.setdefault(base, os.path.join(root, fn))

    os.makedirs(args.out, exist_ok=True)
    matched, missing = [], []
    for p in picks:
        if p in name_map:
            src = name_map[p]
            shutil.copy2(src, os.path.join(args.out, os.path.basename(src)))
            matched.append(p)
        else:
            missing.append(p)

    print("匹配 %d 张，已复制到：%s" % (len(matched), args.out))
    if missing:
        print("未匹配到 %d 张，请核对编号或源文件夹：" % len(missing))
        for m in missing:
            print("  - " + m)


if __name__ == "__main__":
    main()
