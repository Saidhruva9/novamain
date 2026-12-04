import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CATEGORIES, Game } from '../../data/games';
import { GameDimension, GameEngine, GameControl, GameOrientation, GameStatus } from '../../types/game';
import { api } from '../../services';
import {
  processZipPackage,
  processHtmlFile,
  getStarterTemplate,
  saveGameBundleToStorage,
  ProcessedBundle,
} from '../../lib/gameBundle';
import { sound } from '../../lib/sound';
import CoverArtPicker from '../../components/CoverArtPicker';

type UploadMode = 'zip' | 'html' | 'embed_url' | 'code';
type DestinationKind = 'official' | 'indie';

export default function AdminUploadGame() {
  const navigate = useNavigate();

  // Destination & Category
  const [destination, setDestination] = useState<DestinationKind>('official');
  const [uploadMode, setUploadMode] = useState<UploadMode>('zip');

  // Metadata Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [desc, setDesc] = useState('');
  const [gameType, setGameType] = useState<GameDimension>('2d');
  const [engine, setEngine] = useState<GameEngine>('canvas');
  const [version, setVersion] = useState('1.0.0');
  const [orientation, setOrientation] = useState<GameOrientation>('portrait');
  const [status, setStatus] = useState<GameStatus>('published');
  const [emoji, setEmoji] = useState('🎮');
  const [selectedCats, setSelectedCats] = useState<string[]>(['action']);
  const [tagsInput, setTagsInput] = useState('Action, Arcade');
  const [controls, setControls] = useState<GameControl[]>(['keyboard', 'mouse', 'touch']);
  const [developerName, setDeveloperName] = useState('NOVA Studios');
  const [thumbnailUrl, setThumbnailUrl] = useState('');

  // Upload Format States
  // 1. ZIP
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [zipBundle, setZipBundle] = useState<ProcessedBundle | null>(null);
  const [isProcessingZip, setIsProcessingZip] = useState(false);

  // 2. HTML File
  const [htmlFile, setHtmlFile] = useState<File | null>(null);
  const [htmlBundle, setHtmlBundle] = useState<ProcessedBundle | null>(null);

  // 3. Embed URL
  const [embedUrl, setEmbedUrl] = useState('');

  // 4. Raw Code Playground
  const [rawCode, setRawCode] = useState('');

  // Live Playtest Preview State
  const [previewActive, setPreviewActive] = useState(false);
  const [previewRatio, setPreviewRatio] = useState<'portrait' | 'landscape'>('portrait');
  const [previewError, setPreviewError] = useState<string | null>(null);

  // Submission State
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync orientation with gameType default
  useEffect(() => {
    if (gameType === '3d') {
      setOrientation('landscape');
      setPreviewRatio('landscape');
    }
  }, [gameType]);

  // Auto-slugify
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slug || slug === title.toLowerCase().replace(/[^a-z0-9]+/g, '-')) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  };

  // Handle ZIP upload
  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setZipFile(file);
    setIsProcessingZip(true);
    setPreviewActive(false);

    try {
      const bundle = await processZipPackage(file);
      setZipBundle(bundle);
      if (bundle.detectedTitle && !title) {
        setTitle(bundle.detectedTitle);
        setSlug(bundle.detectedTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
      } else if (!title) {
        const base = file.name.replace(/\.zip$/i, '');
        const autoTitle = base.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        setTitle(autoTitle);
        setSlug(base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
      }
      if (bundle.detectedEngine) {
        setEngine(bundle.detectedEngine);
        if (bundle.detectedEngine === 'threejs' || bundle.detectedEngine === 'babylon') {
          setGameType('3d');
          setOrientation('landscape');
        }
      }
      if (bundle.detectedCoverUrl && !thumbnailUrl) {
        setThumbnailUrl(bundle.detectedCoverUrl);
      }
      setPreviewActive(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to inspect ZIP bundle.';
      setError(msg);
    } finally {
      setIsProcessingZip(false);
    }
  };

  // Handle HTML File upload
  const handleHtmlUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setHtmlFile(file);
    setPreviewActive(false);

    try {
      const bundle = await processHtmlFile(file);
      setHtmlBundle(bundle);
      if (bundle.detectedTitle && !title) {
        setTitle(bundle.detectedTitle);
        setSlug(bundle.detectedTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
      } else if (!title) {
        const base = file.name.replace(/\.html?$/i, '');
        const autoTitle = base.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        setTitle(autoTitle);
        setSlug(base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
      }
      if (bundle.detectedEngine) {
        setEngine(bundle.detectedEngine);
        if (bundle.detectedEngine === 'threejs') {
          setGameType('3d');
          setOrientation('landscape');
        }
      }
      if (bundle.detectedCoverUrl && !thumbnailUrl) {
        setThumbnailUrl(bundle.detectedCoverUrl);
      }
      setPreviewActive(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to read HTML file.';
      setError(msg);
    }
  };

  // Load starter template
  const handleLoadTemplate = (eng: GameEngine) => {
    setEngine(eng);
    if (eng === 'threejs') {
      setGameType('3d');
      setOrientation('landscape');
      setPreviewRatio('landscape');
    } else {
      setGameType('2d');
    }
    const template = getStarterTemplate(eng, title || 'My Game');
    setRawCode(template);
    setPreviewActive(true);
  };

  const handleToggleCat = (catId: string) => {
    setSelectedCats((prev) =>
      prev.includes(catId) ? (prev.length > 1 ? prev.filter((c) => c !== catId) : prev) : [...prev, catId]
    );
  };

  const handleToggleControl = (c: GameControl) => {
    setControls((prev) =>
      prev.includes(c) ? (prev.length > 1 ? prev.filter((x) => x !== c) : prev) : [...prev, c]
    );
  };

  // Determine current active preview source
  const getActivePreviewSrc = () => {
    if (uploadMode === 'zip' && zipBundle) {
      return { src: zipBundle.playableUrl };
    }
    if (uploadMode === 'html' && htmlBundle) {
      return { src: htmlBundle.playableUrl, srcDoc: htmlBundle.htmlContent };
    }
    if (uploadMode === 'embed_url' && embedUrl) {
      return { src: embedUrl };
    }
    if (uploadMode === 'code' && rawCode) {
      return { srcDoc: rawCode };
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !slug.trim()) {
      setError('Please provide a game title and ID slug.');
      return;
    }

    // Validate mode input
    if (uploadMode === 'zip' && !zipBundle && !zipFile) {
      setError('Please select and upload a valid .zip game package.');
      return;
    }
    if (uploadMode === 'html' && !htmlBundle && !htmlFile) {
      setError('Please select an HTML5 game file.');
      return;
    }
    if (uploadMode === 'embed_url' && !embedUrl.trim()) {
      setError('Please enter a valid playable game URL (e.g. itch.io embed, GitHub Pages).');
      return;
    }
    if (uploadMode === 'code' && !rawCode.trim()) {
      setError('Please write or load code for the game.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    // Resolve entry point & content
    let finalEntryPoint = '';
    let finalHtmlContent: string | undefined = undefined;
    let finalEmbedUrl: string | undefined = undefined;

    if (uploadMode === 'embed_url') {
      finalEntryPoint = embedUrl.trim();
      finalEmbedUrl = embedUrl.trim();
    } else if (uploadMode === 'html' && htmlBundle) {
      finalEntryPoint = htmlBundle.entryPoint;
      finalHtmlContent = htmlBundle.htmlContent;
    } else if (uploadMode === 'code') {
      finalEntryPoint = 'index.html';
      finalHtmlContent = rawCode;
    } else if (uploadMode === 'zip' && zipBundle) {
      finalEntryPoint = zipBundle.entryPoint;
      finalHtmlContent = zipBundle.htmlContent;
    }

    const cleanSlug = slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom-game';

    // Normalize entry point path
    let safeEntryPoint = finalEntryPoint;
    if (finalEmbedUrl) {
      safeEntryPoint = finalEmbedUrl;
    } else if (!safeEntryPoint || (!safeEntryPoint.startsWith('./games/') && !safeEntryPoint.startsWith('/games/') && !/^(https?:)?\/\//i.test(safeEntryPoint))) {
      safeEntryPoint = `./games/${cleanSlug}/index.html`;
    }

    const isIndie = destination === 'indie';

    const newGame: Game = {
      id: cleanSlug,
      title: title.trim(),
      desc: desc.trim() || `${title} browser game running on ${engine}.`,
      tags: tags.length ? tags : ['Arcade', gameType.toUpperCase(), engine.toUpperCase()],
      categories: selectedCats.length ? selectedCats : ['action'],
      emoji: emoji || (gameType === '3d' ? '🌐' : '🎮'),
      bg:
        gameType === '3d'
          ? 'linear-gradient(160deg,#1c1033 0%,#5a1f8c 50%,#091b33 100%)'
          : 'linear-gradient(160deg,#3a6fd8 0%,#8fb8ff 45%,#2a3d7a 100%)',
      gameType,
      engine,
      entryPoint: safeEntryPoint,
      version: version || '1.0.0',
      supportedControls: controls.length ? controls : ['keyboard', 'touch', 'mouse'],
      orientation,
      status: 'published', // Always ensure uploaded games are published immediately so they can be played without RLS blocks
      assetLocation: `/games/${cleanSlug}`,
      thumbnailUrl: thumbnailUrl.trim() || undefined,
      playable: true,
      isNew: true,
      isIndie,
      developerName: isIndie ? (developerName || 'Independent Creator') : 'NOVA Official Arcade',
      uploadMethod: uploadMode === 'code' ? 'raw_code' : uploadMode,
      htmlContent: finalHtmlContent,
      codeBundle: finalHtmlContent,
      embedUrl: finalEmbedUrl,
      packageZipName: zipFile ? zipFile.name : undefined,
    };

    try {
      sound.playLaunch();

      // Persist bundle into IndexedDB / localStorage for offline playback
      if (finalHtmlContent || finalEmbedUrl) {
        await saveGameBundleToStorage(cleanSlug, {
          htmlContent: finalHtmlContent,
          embedUrl: finalEmbedUrl,
          entryPoint: safeEntryPoint,
          packageZipName: zipFile ? zipFile.name : undefined,
        });
      }

      if (api.saveGame) {
        await api.saveGame(newGame);
      }

      navigate(isIndie ? '/indie' : '/arcade');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to register game.';
      setError(msg);
      setIsSubmitting(false);
    }
  };

  const activeSrc = getActivePreviewSrc();

  return (
    <div className="admin-page-container">
      {/* Header Bar */}
      <div className="admin-header-bar">
        <div>
          <div className="breadcrumbs">
            <Link to="/admin">Admin Dashboard</Link>
            <span>/</span>
            <span className="current">Upload & Publish Game</span>
          </div>
          <h1>Upload Any Game to NOVA</h1>
          <p className="muted text-sm">
            Deploy ZIP archives, HTML5 single files, external embed URLs, or direct game engine code.
          </p>
        </div>

        <Link to="/admin" className="btn ghost">
          ← Cancel
        </Link>
      </div>

      {error && <div className="auth-error-banner">{error}</div>}

      <form onSubmit={handleSubmit} className="admin-upload-grid">
        
        {/* Left Column: Format & File Selection */}
        <div className="admin-col-left flex flex-col gap-6">
          
          {/* Destination Selector */}
          <div className="admin-card">
            <div className="admin-card-header">
              <span className="text-xl">🎯</span>
              <div>
                <h3>1. Platform Destination</h3>
                <p className="text-xs muted">Choose where this title belongs in the catalog</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <button
                type="button"
                className={`destination-select-btn ${destination === 'official' ? 'active' : ''}`}
                onClick={() => {
                  setDestination('official');
                  setDeveloperName('NOVA Official Arcade');
                }}
              >
                <div className="font-bold text-sm flex items-center gap-2">
                  <span>🕹️</span>
                  <span>Official Game Arcade</span>
                </div>
                <div className="text-[11px] muted mt-1">
                  Published as an official first-party title in /arcade and global leaderboards.
                </div>
              </button>

              <button
                type="button"
                className={`destination-select-btn ${destination === 'indie' ? 'active' : ''}`}
                onClick={() => {
                  setDestination('indie');
                  setDeveloperName('Community Creator');
                }}
              >
                <div className="font-bold text-sm flex items-center gap-2">
                  <span>🚀</span>
                  <span>Community Indie Hub</span>
                </div>
                <div className="text-[11px] muted mt-1">
                  Published in the Indie Hub with community upvoting and studio attribution.
                </div>
              </button>
            </div>
          </div>

          {/* Upload Method Selector */}
          <div className="admin-card">
            <div className="admin-card-header">
              <span className="text-xl">📦</span>
              <div>
                <h3>2. Upload Method & Game Source</h3>
                <p className="text-xs muted">Support for any modern 2D, 3D, canvas or WASM format</p>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="ratio-selector my-4">
              <button
                type="button"
                className={`ratio-btn ${uploadMode === 'zip' ? 'active' : ''}`}
                onClick={() => setUploadMode('zip')}
              >
                📁 ZIP Archive
              </button>
              <button
                type="button"
                className={`ratio-btn ${uploadMode === 'html' ? 'active' : ''}`}
                onClick={() => setUploadMode('html')}
              >
                📄 HTML5 File
              </button>
              <button
                type="button"
                className={`ratio-btn ${uploadMode === 'embed_url' ? 'active' : ''}`}
                onClick={() => setUploadMode('embed_url')}
              >
                🔗 Web Embed URL
              </button>
              <button
                type="button"
                className={`ratio-btn ${uploadMode === 'code' ? 'active' : ''}`}
                onClick={() => setUploadMode('code')}
              >
                ⚡ Code Playground
              </button>
            </div>

            {/* Mode 1: ZIP Archive Upload */}
            {uploadMode === 'zip' && (
              <div className="upload-dropzone">
                <input
                  type="file"
                  id="zip-upload"
                  accept=".zip"
                  onChange={handleZipUpload}
                  className="hidden-file-input"
                />
                <label htmlFor="zip-upload" className="dropzone-label">
                  <div className="text-3xl mb-2">📦</div>
                  <div className="font-bold text-sm">
                    {zipFile ? zipFile.name : 'Click or Drag & Drop Game ZIP Archive'}
                  </div>
                  <div className="text-xs muted mt-1">
                    Accepts Godot Web, Unity WebGL, Phaser, Three.js, or HTML5 Canvas ZIP (max 100MB)
                  </div>
                </label>

                {isProcessingZip && (
                  <div className="mt-3 text-xs text-purple-300 flex items-center justify-center gap-2">
                    <span className="pulse-dot" />
                    <span>Unpacking and building virtual asset filesystem…</span>
                  </div>
                )}

                {zipBundle && (
                  <div className="mt-4 p-3 bg-[var(--bg)] border border-[var(--line)] rounded-lg text-left text-xs">
                    <div className="flex items-center justify-between text-emerald-400 font-bold mb-2">
                      <span>✓ Ready for Playback ({zipBundle.files.length} files detected)</span>
                      <span>Entry: {zipBundle.entryPoint}</span>
                    </div>
                    {zipBundle.detectedEngine && (
                      <div className="text-xs text-cyan-300">
                        Detected Engine: <strong>{zipBundle.detectedEngine.toUpperCase()}</strong>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Mode 2: Single HTML File */}
            {uploadMode === 'html' && (
              <div className="upload-dropzone">
                <input
                  type="file"
                  id="html-upload"
                  accept=".html,.htm"
                  onChange={handleHtmlUpload}
                  className="hidden-file-input"
                />
                <label htmlFor="html-upload" className="dropzone-label">
                  <div className="text-3xl mb-2">📄</div>
                  <div className="font-bold text-sm">
                    {htmlFile ? htmlFile.name : 'Click to Upload Single .HTML Game File'}
                  </div>
                  <div className="text-xs muted mt-1">
                    Self-contained HTML5 Canvas, SVG, or WebGL playable files
                  </div>
                </label>

                {htmlBundle && (
                  <div className="mt-4 p-3 bg-[var(--bg)] border border-[var(--line)] rounded-lg text-xs text-emerald-400 font-bold">
                    ✓ HTML Game loaded successfully ({Math.round(htmlBundle.htmlContent.length / 1024)} KB)
                  </div>
                )}
              </div>
            )}

            {/* Mode 3: External Embed URL */}
            {uploadMode === 'embed_url' && (
              <div className="flex flex-col gap-3">
                <label className="text-xs font-semibold">Web Game URL / Playable Link</label>
                <input
                  type="url"
                  className="field"
                  placeholder="https://yourname.itch.io/game or https://example.com/play"
                  value={embedUrl}
                  onChange={(e) => {
                    setEmbedUrl(e.target.value);
                    if (e.target.value.startsWith('http')) {
                      setPreviewActive(true);
                    }
                  }}
                />
                <p className="text-[11px] muted">
                  Embed any web-playable game from itch.io, GitHub Pages, Vercel, Netlify, or custom web servers. Loaded in a sandboxed iframe.
                </p>
              </div>
            )}

            {/* Mode 4: Code Playground & Templates */}
            {uploadMode === 'code' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Load Engine Starter Template:</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      className="btn ghost sm text-[11px]"
                      onClick={() => handleLoadTemplate('canvas')}
                    >
                      🎨 Canvas 2D
                    </button>
                    <button
                      type="button"
                      className="btn ghost sm text-[11px]"
                      onClick={() => handleLoadTemplate('phaser')}
                    >
                      👾 Phaser 3
                    </button>
                    <button
                      type="button"
                      className="btn ghost sm text-[11px]"
                      onClick={() => handleLoadTemplate('threejs')}
                    >
                      🌐 Three.js 3D
                    </button>
                  </div>
                </div>

                <textarea
                  className="field font-mono text-xs"
                  rows={9}
                  placeholder="Paste or write HTML5, CSS & JavaScript game code here..."
                  value={rawCode}
                  onChange={(e) => {
                    setRawCode(e.target.value);
                    if (e.target.value.length > 20) setPreviewActive(true);
                  }}
                />
              </div>
            )}
          </div>

          {/* Metadata & Controls Configuration */}
          <div className="admin-card">
            <div className="admin-card-header">
              <span className="text-xl">⚙️</span>
              <div>
                <h3>3. Game Profile & Controls</h3>
                <p className="text-xs muted">Catalog presentation, controls, and tags</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Game Title *</label>
                <input
                  type="text"
                  className="field"
                  placeholder="e.g. Astro Vanguard 3D"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">ID Slug *</label>
                <input
                  type="text"
                  className="field font-mono text-xs"
                  placeholder="astro-vanguard"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="text-xs font-semibold block mb-1">Short Description</label>
              <textarea
                className="field text-xs"
                rows={2}
                placeholder="High-speed sci-fi arcade runner..."
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 mt-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Dimension</label>
                <select
                  className="field select-field"
                  value={gameType}
                  onChange={(e) => setGameType(e.target.value as GameDimension)}
                >
                  <option value="2d">2D Canvas</option>
                  <option value="3d">3D WebGL</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Engine</label>
                <select
                  className="field select-field"
                  value={engine}
                  onChange={(e) => setEngine(e.target.value as GameEngine)}
                >
                  <option value="canvas">HTML5 Canvas</option>
                  <option value="threejs">Three.js</option>
                  <option value="phaser">Phaser 3</option>
                  <option value="babylon">Babylon.js</option>
                  <option value="playcanvas">PlayCanvas</option>
                  <option value="godot">Godot Web</option>
                  <option value="unity">Unity WebGL</option>
                  <option value="custom">Custom Engine</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Orientation</label>
                <select
                  className="field select-field"
                  value={orientation}
                  onChange={(e) => {
                    const o = e.target.value as GameOrientation;
                    setOrientation(o);
                    setPreviewRatio(o === 'landscape' ? 'landscape' : 'portrait');
                  }}
                >
                  <option value="portrait">Portrait (9:16)</option>
                  <option value="landscape">Landscape (16:9)</option>
                  <option value="any">Responsive / Any</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Developer / Studio Name</label>
                <input
                  type="text"
                  className="field"
                  value={developerName}
                  onChange={(e) => setDeveloperName(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Publication Status</label>
                <select
                  className="field select-field"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as GameStatus)}
                >
                  <option value="published">🚀 Publish Live Immediately</option>
                  <option value="draft">🔒 Save as Private Draft</option>
                </select>
              </div>
            </div>

            {/* Cover Art (Thumbnail) */}
            <div className="mt-4">
              <CoverArtPicker value={thumbnailUrl} onChange={setThumbnailUrl} />
            </div>

            {/* Categories */}
            <div className="mt-4">
              <label className="text-xs font-semibold block mb-2">Categories</label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`cat-pill ${selectedCats.includes(cat.id) ? 'active' : ''}`}
                    onClick={() => handleToggleCat(cat.id)}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Supported Controls */}
            <div className="mt-4">
              <label className="text-xs font-semibold block mb-2">Supported Controls</label>
              <div className="flex items-center gap-3">
                {(['keyboard', 'touch', 'mouse', 'gamepad'] as GameControl[]).map((c) => (
                  <label key={c} className="flex items-center gap-1.5 text-xs cursor-pointer capitalize">
                    <input
                      type="checkbox"
                      checked={controls.includes(c)}
                      onChange={() => handleToggleControl(c)}
                    />
                    <span>{c}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Sandbox Playtest */}
        <div className="admin-col-right flex flex-col gap-6">
          <div className="admin-card sticky top-4">
            <div className="admin-card-header">
              <span className="text-xl">🎮</span>
              <div>
                <h3>Interactive Sandbox Playtest</h3>
                <p className="text-xs muted">Verify gameplay, controls, and performance before saving</p>
              </div>
            </div>

            <div className="flex items-center justify-between my-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold">Aspect:</span>
                <div className="ratio-selector">
                  <button
                    type="button"
                    className={`ratio-btn ${previewRatio === 'portrait' ? 'active' : ''}`}
                    onClick={() => setPreviewRatio('portrait')}
                  >
                    9:16
                  </button>
                  <button
                    type="button"
                    className={`ratio-btn ${previewRatio === 'landscape' ? 'active' : ''}`}
                    onClick={() => setPreviewRatio('landscape')}
                  >
                    16:9
                  </button>
                </div>
              </div>

              {activeSrc && (
                <button
                  type="button"
                  className="btn ghost sm text-xs"
                  onClick={() => setPreviewActive(true)}
                >
                  🔄 Reload
                </button>
              )}
            </div>

            {/* Sandbox Container */}
            <div className="admin-sandbox-wrapper">
              {activeSrc && previewActive ? (
                <div className={`sandbox-frame-container sandbox-${previewRatio}`}>
                  <iframe
                    title="Live Playtest Sandbox"
                    src={activeSrc.src}
                    srcDoc={activeSrc.srcDoc}
                    sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                    allow="fullscreen; autoplay; gamepad"
                    className="sandbox-iframe"
                  />
                </div>
              ) : (
                <div className="sandbox-empty-placeholder">
                  <div className="text-3xl mb-2">🕹️</div>
                  <div className="font-bold text-sm">Sandbox Awaiting Game Source</div>
                  <p className="text-xs muted mt-1 max-w-xs">
                    Upload a ZIP, select an HTML file, enter an embed URL, or click a template to live test your game here.
                  </p>
                </div>
              )}
            </div>

            <div className="admin-action-bar mt-6">
              <button
                type="submit"
                className="btn primary lg w-full justify-center"
                disabled={isSubmitting}
              >
                <span>{isSubmitting ? 'Registering Game…' : '🚀 Save & Deploy Game to Catalog'}</span>
              </button>
            </div>
          </div>
        </div>

      </form>
    </div>
  );
}
