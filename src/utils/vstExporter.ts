import JSZip from 'jszip';
import { VstExportConfig } from '../types/pitch';
import araDocumentCppRaw from '../../vst3/Source/AraDocument.cpp?raw';
import araDocumentHRaw from '../../vst3/Source/AraDocument.h?raw';
import pitchEngineCppRaw from '../../vst3/Source/PitchEngine.cpp?raw';
import pitchEngineHRaw from '../../vst3/Source/PitchEngine.h?raw';
import pluginEditorCppRaw from '../../vst3/Source/PluginEditor.cpp?raw';
import pluginEditorHRaw from '../../vst3/Source/PluginEditor.h?raw';
import pluginProcessorCppRaw from '../../vst3/Source/PluginProcessor.cpp?raw';
import pluginProcessorHRaw from '../../vst3/Source/PluginProcessor.h?raw';

export interface GeneratedVstFile {
  path: string;
  language: 'cmake' | 'cpp' | 'markdown' | 'bash' | 'batch' | 'yaml';
  content: string;
}

export const LATEST_VST_VERSION = '1.2.5';

function sanitizeIdentifier(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]/g, '');
  return cleaned.length > 0 ? cleaned : 'MeLuadyne';
}

const VST_VERSION_KEY = 'meluadyne_vst_export_version_v2';

export function loadSavedVstVersion(): string {
  try {
    const saved = localStorage.getItem(VST_VERSION_KEY);
    if (saved && /^\d+\.\d+\.\d+$/.test(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return LATEST_VST_VERSION;
}

export function incrementPatchVersion(version: string): string {
  const m = version.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return '1.2.5';
  const major = Number(m[1]);
  const minor = Number(m[2]);
  const patch = Number(m[3]) + 1;
  return `${major}.${minor}.${patch}`;
}

export function saveNextVstVersion(currentVersion: string): string {
  const next = incrementPatchVersion(currentVersion);
  try {
    localStorage.setItem(VST_VERSION_KEY, next);
  } catch {
    // ignore storage errors
  }
  return next;
}

function makeTimestampSlug(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function sanitizeFourCC(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, '');
  if (cleaned.length >= 4) return cleaned.slice(0, 4);
  return (cleaned + fallback).slice(0, 4);
}

function versionToBundleSlug(version: string): string {
  return version.replace(/[^a-zA-Z0-9]/g, '');
}

export function generateJuceVstProjectFiles(config: VstExportConfig): GeneratedVstFile[] {
  const targetName = sanitizeIdentifier(config.pluginName);
  const version = (config.version || LATEST_VST_VERSION).trim();
  const versionSlug = versionToBundleSlug(version) || '110';
  const mfgCode = sanitizeFourCC(config.manufacturerCode, 'LocA');
  const plugCode = sanitizeFourCC(config.pluginCode, 'ML11');
  const isAra = config.enableAra2;
  const productName = `${targetName}_v${version}`;

  const cmake = `cmake_minimum_required(VERSION 3.22)
project(${targetName} VERSION ${version})

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Versioned folder & plugin naming so multiple versions never overwrite or collide in Cubase
set(MELUADYNE_VERSION_TAG "v\${PROJECT_VERSION}")
set(MELUADYNE_PRODUCT_NAME "${targetName}_\${MELUADYNE_VERSION_TAG}")

# JUCE 7.0.12 (supports offline -DJUCE_DIR=/path/to/JUCE or FetchContent for GitHub Actions)
if(DEFINED JUCE_DIR AND EXISTS "\${JUCE_DIR}/CMakeLists.txt")
    add_subdirectory(\${JUCE_DIR} JUCE)
else()
    include(FetchContent)
    FetchContent_Declare(
        JUCE
        GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
        GIT_TAG 7.0.12
        GIT_SHALLOW TRUE
    )
    FetchContent_MakeAvailable(JUCE)
endif()
${
  isAra
    ? `
# Celemony ARA_SDK 2.2.0 (required for Cubase ARA2 Extension like Melodyne!)
if(DEFINED ARA_SDK_DIR AND EXISTS "\${ARA_SDK_DIR}/ARA_Library")
    juce_set_ara_sdk_path("\${ARA_SDK_DIR}")
else()
    include(FetchContent)
    FetchContent_Declare(
        ARA_SDK
        GIT_REPOSITORY https://github.com/Celemony/ARA_SDK.git
        GIT_TAG releases/2.2.0
        GIT_SHALLOW TRUE
    )
    FetchContent_GetProperties(ARA_SDK)
    if(NOT ara_sdk_POPULATED)
        FetchContent_Populate(ARA_SDK)
    endif()
    juce_set_ara_sdk_path("\${ara_sdk_SOURCE_DIR}")
endif()
`
    : ''
}
juce_add_plugin(${targetName}
    COMPANY_NAME "${config.manufacturer}"
    IS_SYNTH FALSE
    NEEDS_MIDI_INPUT FALSE
    NEEDS_MIDI_OUTPUT ${config.includeMidiOut ? 'TRUE' : 'FALSE'}
    IS_MIDI_EFFECT FALSE
    EDITOR_WANTS_KEYBOARD_FOCUS TRUE
    COPY_PLUGIN_AFTER_BUILD FALSE
    PLUGIN_MANUFACTURER_CODE ${mfgCode}
    PLUGIN_CODE ${plugCode}
    FORMATS VST3
    VST3_CATEGORIES Fx PitchShift Vocal
    PRODUCT_NAME "\${MELUADYNE_PRODUCT_NAME}"
    BUNDLE_ID "com.${config.manufacturer.toLowerCase().replace(/[^a-z0-9]/g, '') || 'localaudio'}.${targetName.toLowerCase()}.v${versionSlug}"${
      isAra
        ? `
    IS_ARA_EFFECT TRUE
    ARA_ANALYSIS_TYPES kARAContentTypeNotes kARAContentTypeTempoEntries kARAContentTypeBarSignatures kARAContentTypeKeySignatures
    ARA_TRANSFORMATION_FLAGS kARAPlaybackTransformationTimestretch kARAPlaybackTransformationTimestretchReflectingTempo`
        : ''
    }
)

juce_generate_juce_header(${targetName})

target_sources(${targetName}
    PRIVATE
        Source/PitchEngine.h
        Source/PitchEngine.cpp${
          isAra
            ? `
        Source/AraDocument.h
        Source/AraDocument.cpp`
            : ''
        }
        Source/PluginProcessor.h
        Source/PluginProcessor.cpp
        Source/PluginEditor.h
        Source/PluginEditor.cpp
)

target_compile_definitions(${targetName}
    PUBLIC
        JUCE_WEB_BROWSER=0
        JUCE_USE_CURL=0
        JUCE_VST3_CAN_REPLACE_VST2=0
        JUCE_DISPLAY_SPLASH_SCREEN=0
)

target_compile_options(${targetName}
    PRIVATE
        $<$<CXX_COMPILER_ID:MSVC>:/utf-8>
)

target_link_libraries(${targetName}
    PRIVATE
        juce::juce_audio_utils
        juce::juce_dsp
    PUBLIC
        juce::juce_recommended_config_flags
        juce::juce_recommended_lto_flags
        juce::juce_recommended_warning_flags
)
`;

  // Patch version badge in PluginEditor.cpp so UI matches exported config version
  const editorCpp = pluginEditorCppRaw.replace(
    /v1\.2\.4/g,
    `v${version}`
  );

  const githubWorkflow = `name: Build ${config.pluginName} (${isAra ? 'ARA2 ' : ''}VST3 for Cubase)

on:
  push:
    branches: [ main, master ]
    tags: [ 'v*' ]
  workflow_dispatch:

jobs:
  build:
    name: Build \${{ matrix.os_label }}
    runs-on: \${{ matrix.os }}
    strategy:
      fail-fast: false
      matrix:
        include:
          - os: windows-2022
            os_label: Windows_x64
            generator_flag: ""
            extra_cmake: -A x64
            vst3_glob: build/${targetName}_artefacts/Release/VST3/*.vst3

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Extract plugin version
        id: ver
        shell: bash
        run: |
          CMAKE_FILE="CMakeLists.txt"
          if [ -f "vst3/CMakeLists.txt" ]; then CMAKE_FILE="vst3/CMakeLists.txt"; fi
          VER=$(grep -Eo 'project\\(${targetName} VERSION [0-9]+\\.[0-9]+\\.[0-9]+\\)' "$CMAKE_FILE" | grep -Eo '[0-9]+\\.[0-9]+\\.[0-9]+')
          if [ -z "$VER" ]; then VER="${version}"; fi
          PKG_NAME="${targetName}_v\${VER}_${isAra ? 'ARA2_' : ''}VST3_\${{ matrix.os_label }}"
          echo "version=\${VER}" >> "$GITHUB_OUTPUT"
          echo "pkg_name=\${PKG_NAME}" >> "$GITHUB_OUTPUT"

      - name: Configure CMake (JUCE 7.0.12${isAra ? ' + ARA_SDK 2.2.0' : ''})
        run: |
          cmake -S . -B build \${{ matrix.generator_flag }} \${{ matrix.extra_cmake }} -DCMAKE_BUILD_TYPE=Release

      - name: Build VST3 (Release)
        run: |
          cmake --build build --config Release --parallel

      - name: Package versioned folder and ZIP artifact
        shell: bash
        run: |
          PKG_DIR="dist/\${{ steps.ver.outputs.pkg_name }}"
          mkdir -p "$PKG_DIR"
          cp -r \${{ matrix.vst3_glob }} "$PKG_DIR/"
          echo "${targetName} v\${{ steps.ver.outputs.version }} (\${{ matrix.os_label }})" > "$PKG_DIR/VERSION.txt"
          ls -la "$PKG_DIR"

      - name: Upload \${{ steps.ver.outputs.pkg_name }}.zip
        uses: actions/upload-artifact@v4
        with:
          name: \${{ steps.ver.outputs.pkg_name }}
          path: dist/\${{ steps.ver.outputs.pkg_name }}/
          retention-days: 30
`;

  const winBat = `@echo off
set VERSION=${version}
set PKG_DIR=${targetName}_v%VERSION%_${isAra ? 'ARA2_' : ''}VST3_Windows_x64
echo === Building ${targetName} v%VERSION% (${isAra ? 'ARA2 ' : ''}VST3 for Cubase) ===
cmake -B build_v%VERSION% -G "Visual Studio 17 2022" -A x64 -DCMAKE_BUILD_TYPE=Release
cmake --build build_v%VERSION% --config Release --parallel
if not exist "%PKG_DIR%" mkdir "%PKG_DIR%"
xcopy /E /I /Y "build_v%VERSION%\\${targetName}_artefacts\\Release\\VST3\\${productName}.vst3" "%PKG_DIR%\\${productName}.vst3\\"
echo Done! Copy "%PKG_DIR%\\${productName}.vst3" vao C:\\Program Files\\Common Files\\VST3\\
pause
`;

  const macSh = `#!/usr/bin/env bash
set -e
VERSION="${version}"
PKG_DIR="${targetName}_v\${VERSION}_${isAra ? 'ARA2_' : ''}VST3_macOS_Universal"
echo "=== Building ${targetName} v\${VERSION} (${isAra ? 'ARA2 ' : ''}VST3 for Cubase macOS) ==="
cmake -B "build_v\${VERSION}" -G Xcode -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES="arm64;x86_64"
cmake --build "build_v\${VERSION}" --config Release -j
mkdir -p "$PKG_DIR"
cp -r "build_v\${VERSION}/${targetName}_artefacts/Release/VST3/${productName}.vst3" "$PKG_DIR/"
echo "Done! Copy \${PKG_DIR}/${productName}.vst3 vao ~/Library/Audio/Plug-Ins/VST3/"
`;

  const readme = `# Hướng dẫn build ${config.pluginName} v${version} (${isAra ? 'ARA2 ' : ''}VST3 cho Cubase) trên GitHub

Mỗi bản update tự động đổi tên **cả thư mục \`.vst3\` lẫn file \`.zip\`** theo version để không bị trùng hay ghi đè/xóa mất bản cũ:
- File tải về từ GitHub Actions: \`${targetName}_v${version}_${isAra ? 'ARA2_' : ''}VST3_Windows_x64.zip\`
- Thư mục plugin bên trong: \`${productName}.vst3\`
- Mã \`PLUGIN_CODE\`: \`${plugCode}\` (cài song song cùng các bản cũ được!)

## Các bước build trên GitHub
1. Giải nén file ZIP này và push toàn bộ lên repo GitHub (đảm bảo có cả \`.github/workflows/build-ara-vst3.yml\`).
2. Vào tab **Actions** → chọn workflow đang chạy → chờ dấu tích xanh.
3. Tải artifact **\`${targetName}_v${version}_${isAra ? 'ARA2_' : ''}VST3_Windows_x64.zip\`**.
4. Copy thư mục **\`${productName}.vst3\`** vào:
   - **Windows**: \`C:\\Program Files\\Common Files\\VST3\\\`
   - **macOS**: \`~/Library/Audio/Plug-Ins/VST3/\`
5. Mở Cubase → **Studio → VST Plug-in Manager → Rescan** → ${
    isAra
      ? `chọn Audio Event vocal → **Audio → Extensions → ${productName}**.`
      : `mở Insert FX chọn **${productName}**.`
  }
`;

  const files: GeneratedVstFile[] = [
    { path: 'README_GITHUB_BUILD.md', language: 'markdown', content: readme },
  ];

  if (config.includeGithubWorkflow) {
    files.push({ path: '.github/workflows/build-ara-vst3.yml', language: 'yaml', content: githubWorkflow });
  }

  files.push(
    { path: 'CMakeLists.txt', language: 'cmake', content: cmake },
    { path: 'Source/PitchEngine.h', language: 'cpp', content: pitchEngineHRaw },
    { path: 'Source/PitchEngine.cpp', language: 'cpp', content: pitchEngineCppRaw }
  );

  if (isAra) {
    files.push(
      { path: 'Source/AraDocument.h', language: 'cpp', content: araDocumentHRaw },
      { path: 'Source/AraDocument.cpp', language: 'cpp', content: araDocumentCppRaw }
    );
  }

  files.push(
    { path: 'Source/PluginProcessor.h', language: 'cpp', content: pluginProcessorHRaw },
    { path: 'Source/PluginProcessor.cpp', language: 'cpp', content: pluginProcessorCppRaw },
    { path: 'Source/PluginEditor.h', language: 'cpp', content: pluginEditorHRaw },
    { path: 'Source/PluginEditor.cpp', language: 'cpp', content: editorCpp },
    { path: 'build_windows.bat', language: 'batch', content: winBat },
    { path: 'build_macos.sh', language: 'bash', content: macSh }
  );

  return files;
}

export async function downloadJuceVstZip(config: VstExportConfig): Promise<{ zipName: string; exportedVersion: string; nextVersion: string }> {
  const exportedVersion = config.version || LATEST_VST_VERSION;
  const files = generateJuceVstProjectFiles({ ...config, version: exportedVersion });
  const zip = new JSZip();
  const baseName = sanitizeIdentifier(config.pluginName);
  const stamp = makeTimestampSlug();
  const folderName = `${baseName}_v${exportedVersion}_${stamp}`;
  const root = zip.folder(folderName);
  if (!root) {
    return { zipName: `${folderName}.zip`, exportedVersion, nextVersion: saveNextVstVersion(exportedVersion) };
  }

  for (const file of files) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const zipName = `${folderName}_${config.enableAra2 ? 'ARA2_' : ''}VST3_GitHub.zip`;
  const a = document.createElement('a');
  a.href = url;
  a.download = zipName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  const nextVersion = saveNextVstVersion(exportedVersion);
  return { zipName, exportedVersion, nextVersion };
}
