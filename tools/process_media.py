#!/usr/bin/env python3
"""Prepares videos listed in content/videos.json for the website.

For every video it makes sure there is:
  - a web-sized MP4 (H.264, at most 720 px on the short side, fast start)
  - a still frame:      media/posters/<name>.jpg
  - a short silent loop: media/previews/<name>.webp
Run with --check to only report whether anything needs doing (exit 0 = nothing to do).
"""
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'content', 'videos.json')
MAX_MB = 12


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def probe(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                          'stream=codec_name,width,height:format=duration', '-of', 'json', path],
                         capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    s = (j.get('streams') or [{}])[0]
    return s.get('codec_name'), int(s.get('width') or 0), int(s.get('height') or 0), float(j.get('format', {}).get('duration') or 0)


def local(web_path):
    return os.path.join(ROOT, web_path.lstrip('/'))


def needs_encode(path):
    if not path.lower().endswith('.mp4'):
        return True
    if os.path.getsize(path) > MAX_MB * 1024 * 1024:
        return True
    codec, w, h, _ = probe(path)
    return codec != 'h264' or min(w, h) > 720


def plan(videos):
    todo = []
    for v in videos:
        src = v.get('video') or ''
        p = local(src)
        if not src or not os.path.isfile(p):
            print('missing file, skipped:', src)
            continue
        stem = os.path.splitext(os.path.basename(p))[0]
        jobs = []
        if needs_encode(p):
            jobs.append('encode')
        if not os.path.isfile(os.path.join(ROOT, 'media', 'posters', stem + '.jpg')):
            jobs.append('poster')
        if not os.path.isfile(os.path.join(ROOT, 'media', 'previews', stem + '.webp')):
            jobs.append('preview')
        if jobs:
            todo.append((v, p, stem, jobs))
    return todo


def main():
    data = json.load(open(DATA, encoding='utf-8'))
    videos = data.get('videos') or []
    todo = plan(videos)
    if '--check' in sys.argv:
        print('work to do' if todo else 'nothing to do')
        sys.exit(1 if todo else 0)
    changed = False
    for v, p, stem, jobs in todo:
        print('preparing', os.path.basename(p), jobs)
        if 'encode' in jobs:
            out = os.path.join(ROOT, 'media', 'videos', stem + '.mp4')
            tmp = out + '.tmp.mp4'
            vf = "scale='if(gte(iw,ih),-2,min(720,iw))':'if(gte(iw,ih),min(720,ih),-2)',fps=30"
            run(['ffmpeg', '-y', '-v', 'error', '-i', p, '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27',
                 '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', tmp])
            os.replace(tmp, out)
            if os.path.abspath(p) != os.path.abspath(out):
                os.remove(p)
            v['video'] = '/media/videos/' + stem + '.mp4'
            p = out
            changed = True
        _, w, h, dur = probe(p)
        at = f'{min(max(dur * 0.3, 0), max(dur - 3, 0)):.2f}'
        if 'poster' in jobs:
            run(['ffmpeg', '-y', '-v', 'error', '-ss', at, '-i', p, '-frames:v', '1',
                 '-vf', 'scale=540:960:force_original_aspect_ratio=increase,crop=540:960', '-q:v', '4',
                 os.path.join(ROOT, 'media', 'posters', stem + '.jpg')])
        if 'preview' in jobs:
            run(['ffmpeg', '-y', '-v', 'error', '-ss', at, '-t', '2.6', '-i', p, '-an',
                 '-vf', 'fps=12,scale=240:426:force_original_aspect_ratio=increase,crop=240:426',
                 '-c:v', 'libwebp', '-loop', '0', '-quality', '60', '-compression_level', '4',
                 os.path.join(ROOT, 'media', 'previews', stem + '.webp')])
    if changed:
        with open(DATA, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
            f.write('\n')


if __name__ == '__main__':
    main()
