import React, { useEffect, useRef, useState } from 'react';
import { AlgorithmMode, CanvasTheme, DemoStyle } from '../types/pitch';

interface MelodyneMenuBarProps {
  algorithm: AlgorithmMode;
  canvasTheme: CanvasTheme;
  canUndo: boolean;
  canRedo: boolean;
  onImportAudio: () => void;
  onToggleRecord: () => void;
  onLoadDemo: (style: DemoStyle) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectAll: () => void;
  onResetAll: () => void;
  onAlgorithmChange: (algo: AlgorithmMode) => void;
  onToggleTheme: () => void;
  onExportWav: () => void;
  onOpenVstExport: () => void;
}

type MenuKey = 'settings' | 'edit' | 'algorithm' | 'options' | 'help';

export const MelodyneMenuBar: React.FC<MelodyneMenuBarProps> = ({
  algorithm,
  canvasTheme,
  canUndo,
  canRedo,
  onImportAudio,
  onToggleRecord,
  onLoadDemo,
  onUndo,
  onRedo,
  onSelectAll,
  onResetAll,
  onAlgorithmChange,
  onToggleTheme,
  onExportWav,
  onOpenVstExport,
}) => {
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const isClassic = canvasTheme === 'classic';

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const menuBtnCls = (key: MenuKey) =>
    `px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap transition-colors rounded-[2px] ${
      openMenu === key
        ? isClassic
          ? 'bg-[#c7cad0] text-[#111317]'
          : 'bg-[#2a2e38] text-white'
        : isClassic
          ? 'text-[#1c1f24] hover:bg-[#d4d6db]'
          : 'text-[#cfd4de] hover:bg-[#23262e]'
    }`;

  const itemCls =
    'w-full text-left px-3 py-1.5 text-[11.5px] flex items-center justify-between gap-6 whitespace-nowrap transition-colors disabled:opacity-35 ' +
    (isClassic
      ? 'text-[#1a1d22] hover:bg-[#e67e32] hover:text-white'
      : 'text-[#e6e8ec] hover:bg-[#e67e32] hover:text-white');

  const panelCls =
    'absolute left-0 top-full mt-[1px] z-50 min-w-[200px] py-1 rounded-[2px] border shadow-xl ' +
    (isClassic
      ? 'bg-[#f4f5f7] border-[#9da1aa]'
      : 'bg-[#1c1f25] border-[#343946]');

  const divCls = isClassic ? 'my-1 border-t border-[#d8dbe1]' : 'my-1 border-t border-[#2a2e38]';

  const run = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  return (
    <div
      ref={barRef}
      className={`h-[26px] flex items-center justify-between px-2 border-b select-none transition-colors ${
        isClassic
          ? 'bg-[#ececef] border-[#b4b7be] text-[#1c1f24]'
          : 'bg-[#181a1f] border-[#2a2e37] text-[#e6e8ec]'
      }`}
    >
      {/* Left: Classic Melodyne Studio Menu Items */}
      <div className="flex items-center gap-0.5">
        <div className="relative">
          <button onClick={() => setOpenMenu(openMenu === 'settings' ? null : 'settings')} className={menuBtnCls('settings')}>
            Settings
          </button>
          {openMenu === 'settings' && (
            <div className={panelCls}>
              <button className={itemCls} onClick={() => run(onImportAudio)}>
                <span>Mở file Audio (WAV/MP3)...</span>
              </button>
              <button className={itemCls} onClick={() => run(onToggleRecord)}>
                <span>Thu âm trực tiếp qua Mic</span>
              </button>
              <div className={divCls} />
              <button className={itemCls} onClick={() => run(onExportWav)}>
                <span>Xuất WAV 24-bit Offline</span>
              </button>
              <button className={itemCls} onClick={() => run(onOpenVstExport)}>
                <span>Xuất VST3 cho Cubase (GitHub)...</span>
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')} className={menuBtnCls('edit')}>
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className={panelCls}>
              <button className={itemCls} disabled={!canUndo} onClick={() => run(onUndo)}>
                <span>Hoàn tác (Undo)</span>
                <span className="opacity-55 font-mono text-[10px]">Ctrl+Z</span>
              </button>
              <button className={itemCls} disabled={!canRedo} onClick={() => run(onRedo)}>
                <span>Làm lại (Redo)</span>
                <span className="opacity-55 font-mono text-[10px]">Ctrl+Y</span>
              </button>
              <div className={divCls} />
              <button className={itemCls} onClick={() => run(onSelectAll)}>
                <span>Chọn tất cả nốt</span>
                <span className="opacity-55 font-mono text-[10px]">Ctrl+A</span>
              </button>
              <button className={itemCls} onClick={() => run(onResetAll)}>
                <span>Khôi phục tất cả nốt gốc</span>
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => setOpenMenu(openMenu === 'algorithm' ? null : 'algorithm')} className={menuBtnCls('algorithm')}>
            Algorithm
          </button>
          {openMenu === 'algorithm' && (
            <div className={panelCls}>
              <button className={itemCls} onClick={() => run(() => onAlgorithmChange('melodic'))}>
                <span>{algorithm === 'melodic' ? '✓ ' : ''}Melodic (Vocal)</span>
              </button>
              <button className={itemCls} onClick={() => run(() => onAlgorithmChange('universal'))}>
                <span>{algorithm === 'universal' ? '✓ ' : ''}Universal</span>
              </button>
              <button className={itemCls} onClick={() => run(() => onAlgorithmChange('percussive'))}>
                <span>{algorithm === 'percussive' ? '✓ ' : ''}Percussive</span>
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => setOpenMenu(openMenu === 'options' ? null : 'options')} className={menuBtnCls('options')}>
            Options
          </button>
          {openMenu === 'options' && (
            <div className={panelCls}>
              <button className={itemCls} onClick={() => run(onToggleTheme)}>
                <span>{isClassic ? 'Chuyển nền tối (Dark Mode)' : 'Chuyển nền sáng (Melodyne Classic)'}</span>
              </button>
              <div className={divCls} />
              <button className={itemCls} onClick={() => run(() => onLoadDemo('pop'))}>
                <span>Tải mẫu: Pop Lead (C Major)</span>
              </button>
              <button className={itemCls} onClick={() => run(() => onLoadDemo('ballad'))}>
                <span>Tải mẫu: Ballad (A Minor)</span>
              </button>
              <button className={itemCls} onClick={() => run(() => onLoadDemo('rnb'))}>
                <span>Tải mẫu: R&amp;B Run (F Major)</span>
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => setOpenMenu(openMenu === 'help' ? null : 'help')} className={menuBtnCls('help')}>
            Help
          </button>
          {openMenu === 'help' && (
            <div className={panelCls}>
              <div className="px-3 py-2 text-[11px] leading-relaxed opacity-85">
                <p className="font-semibold mb-1">Phím tắt MeLửa-dyne</p>
                <p>Đè chuột phải + kéo: chọn công cụ nhanh</p>
                <p>Space: Phát / Dừng</p>
                <p>Double-click nốt: căn giữa cao độ</p>
                <p>Alt + kéo: chỉnh mịn cents</p>
                <p>1–6: chuyển công cụ chính</p>
                <p>7 / L: vẽ line giống Vovious</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Classic MeLửa-dyne studio wordmark — red "Lửa" only */}
      <div className="flex items-center gap-1 pr-2 whitespace-nowrap shrink-0">
        <span
          className={`font-display text-[12px] font-bold tracking-tight ${
            isClassic ? 'text-[#242830]' : 'text-[#f2f4f7]'
          }`}
        >
          Me<span className={isClassic ? 'text-[#dc2626]' : 'text-[#ef4444]'}>Lửa</span>-dyne
        </span>
        <span
          className={`text-[11px] font-normal ${
            isClassic ? 'text-[#555b66]' : 'text-[#8e96a6]'
          }`}
        >
          studio
        </span>
      </div>
    </div>
  );
};
