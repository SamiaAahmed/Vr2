import { useState } from "react";
import { getVolume, setVolume, startAudio } from "../lib/audio";

const styles = `
.music{display:flex;align-items:center;gap:12px;font-size:22px;padding:18px 34px;border-radius:40px;box-shadow:0 0 22px #d4ff1faa;transition:transform .2s}
.music:hover{transform:scale(1.08) rotate(-2deg)}
.music:active{transform:scale(.94)}
.eq{display:flex;align-items:flex-end;gap:3px;height:22px}
.eq i{width:5px;height:100%;background:#181466;border-radius:3px;transform-origin:bottom;animation:eq .7s ease-in-out infinite alternate}
.eq i:nth-child(2){animation-delay:.25s}
.eq i:nth-child(3){animation-delay:.5s}
.eq.off i{animation:none;transform:scaleY(.2)}
.volume{display:flex;align-items:center;gap:16px;background:#181466;padding:12px 20px;border-radius:40px;border:2px solid #d4ff1f;box-shadow:0 0 22px #d4ff1f88;animation:pop .45s cubic-bezier(.3,1.8,.5,1)}
.volume input{-webkit-appearance:none;appearance:none;width:220px;height:12px;border-radius:12px;outline-offset:6px;cursor:grab}
.volume input::-webkit-slider-thumb{-webkit-appearance:none;width:32px;height:32px;border-radius:50%;background:#fff;border:6px solid #ff3d9a;transition:transform .2s cubic-bezier(.3,1.8,.5,1)}
.volume input:active{cursor:grabbing}
.volume input:active::-webkit-slider-thumb{transform:scale(1.35)}
@keyframes eq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
@keyframes pop{from{transform:scale(.3);opacity:0}}
`;

export default function SoundControl() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(getVolume());

  const change = (next) => {
    startAudio();
    setValue(next);
    setVolume(next);
  };

  return (
    <>
      <style>{styles}</style>
      <button className="music" onClick={() => { startAudio(); setOpen(!open); }}>
        <span className={value ? "eq" : "eq off"} aria-hidden="true"><i /><i /><i /></span>
        Music
      </button>
      {open && (
        <div className="volume">
          <input type="range" aria-label="Music volume" min="0" max="1" step="0.01" value={value} onChange={(e) => change(Number(e.target.value))} style={{ background: `linear-gradient(90deg, #d4ff1f ${value * 100}%, #5a52e0 ${value * 100}%)` }} />
          <button onClick={() => change(value ? 0 : 0.7)}>{value ? "Mute" : "Unmute"}</button>
        </div>
      )}
    </>
  );
}