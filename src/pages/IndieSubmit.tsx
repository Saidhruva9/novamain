import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services';
import { useApp } from '../store';
import { GameDimension, GameEngine, GameControl, GameOrientation } from '../types/game';
import { CATEGORIES } from '../data/games';
import {
  processZipPackage,
  processHtmlFile,
  getStarterTemplate,
  saveGameBundleToStorage,
  ProcessedBundle,
} from '../lib/gameBundle';
import { sound } from '../lib/sound';
import CoverArtPicker from '../components/CoverArtPicker';

type UploadMode = 'zip' | 'html' | 'embed_url' | 'code';

export default function IndieSubmit() {
  const { user, openAuthModal } = useApp();
  const nav = useNavigate();

  // Multi-section steps
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Section 1: Game Information
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [detailedDesc, setDetailedDesc] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['action']);
  const [gameType, setGameType] = useState<GameDimension>('2d');
  const [engine, setEngine] = useState<GameEngine>('canvas');
  const [version, setVersion] = useState('1.0.0');
  const [orientation, setOrientation] = useState<GameOrientation>('portrait');
  const [supportedControls, setSupportedControls] = useState<GameControl[]>(['keyboard', 'touch', 'mouse']);

  // Section 2: Developer Information
  const [devName, setDevName] = useState(user?.displayName || '');
  const [teamName, setTeamName] = useState('');
  const [devEmail, setDevEmail] = useState(user?.email || '');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // Section 3: Upload Mode & Formats
  const [uploadMode, setUploadMode] = useState<UploadMode>('zip');

  // Format 1: ZIP
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [zipBundle, setZipBundle] = useState<ProcessedBundle | null>(null);
  const [isProcessingZip, setIsProcessingZip] = useState(false);

  // Format 2: Single HTML
  const [htmlFile, setHtmlFile] = useState<File | null>(null);
  const [htmlBundle, setHtmlBundle] = useState<ProcessedBundle | null>(null);

  // Format 3: External Embed URL
  const [embedUrl, setEmbedUrl] = useState('');

  // Format 4: Raw Code Playground
  const [rawCode, setRawCode] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');

  // In-wizard sandbox playtest
  const [playtestActive, setPlaytestActive] = useState(false);
  const [sandboxRatio, setSandboxRatio] = useState<'portrait' | 'landscape'>('portrait');

  // Status & Feedback
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleCategory = (catId: string) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? (prev.length > 1 ? prev.filter((c) => c !== catId) : prev) : [...prev, catId]
    );
  };

  const toggleControl = (ctrl: GameControl) => {
    setSupportedControls((prev) =>
      prev.includes(ctrl) ? (prev.length > 1 ? prev.filter((c) => c !== ctrl) : prev) : [...prev, ctrl]
    );
  };

  // ZIP Handler
  const handleZipSelection = async (file: File) => {
    if (!file.name.endsWith('.zip')) {
      setErrorMessage('Please select a valid .zip archive.');
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setErrorMessage('Game package exceeds maximum limit of 100 MB.');
      return;
    }

    setErrorMessage(null);
    setZipFile(file);
    setIsProcessingZip(true);
    setPlaytestActive(false);

    try {
      const bundle = await processZipPackage(file);
      setZipBundle(bundle);
      if (bundle.detectedEngine) {
        setEngine(bundle.detectedEngine);
        if (bundle.detectedEngine === 'threejs' || bundle.detectedEngine === 'babylon') {
          setGameType('3d');
          setOrientation('landscape');
          setSandboxRatio('landscape');
        }
      }
      if (bundle.detectedCoverUrl && !thumbnailUrl) {
        setThumbnailUrl(bundle.detectedCoverUrl);
      }
      setPlaytestActive(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to inspect ZIP bundle.';
      setErrorMessage(msg);
    } finally {
      setIsProcessingZip(false);
    }
  };

  // HTML File Handler
  const handleHtmlSelection = async (file: File) => {
    setErrorMessage(null);
    setHtmlFile(file);
    setPlaytestActive(false);

    try {
      const bundle = await processHtmlFile(file);
      setHtmlBundle(bundle);
      if (bundle.detectedEngine) {
        setEngine(bundle.detectedEngine);
        if (bundle.detectedEngine === 'threejs') {
          setGameType('3d');
          setOrientation('landscape');
          setSandboxRatio('landscape');
        }
      }
      setPlaytestActive(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to read HTML file.';
      setErrorMessage(msg);
    }
  };

  // Template loader
  const handleLoadTemplate = (eng: GameEngine) => {
    setEngine(eng);
    if (eng === 'threejs') {
      setGameType('3d');
      setOrientation('landscape');
      setSandboxRatio('landscape');
    } else {
      setGameType('2d');
    }
    const tpl = getStarterTemplate(eng, title || 'Indie Game');
    setRawCode(tpl);
    setPlaytestActive(true);
  };

  // Get active preview source for in-wizard sandbox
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

  const handleSubmit = async () => {
    if (!title || !desc || !devName || !devEmail) {
      setErrorMessage('Please complete all required fields.');
      return;
    }

    // Mode validations
    if (uploadMode === 'zip' && !zipBundle && !zipFile) {
      setErrorMessage('Please upload a valid .zip game package.');
      return;
    }
    if (uploadMode === 'html' && !htmlBundle && !htmlFile) {
      setErrorMessage('Please upload a valid .html game file.');
      return;
    }
    if (uploadMode === 'embed_url' && !embedUrl.trim()) {
      setErrorMessage('Please enter your web game embed URL.');
      return;
    }
    if (uploadMode === 'code' && !rawCode.trim()) {
      setErrorMessage('Please write or load code for the game.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    setUploadProgress(20);

    let finalEntryPoint = 'index.html';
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

    try {
      const timer = setInterval(() => {
        setUploadProgress((p) => (p < 90 ? p + 20 : p));
      }, 150);

      const submission = await api.submitIndieGame!({
        developerId: user?.id || 'dev-' + Date.now(),
        developerName: devName.trim(),
        developerEmail: devEmail.trim(),
        teamName: teamName.trim() || undefined,
        portfolioUrl: portfolioUrl.trim() || undefined,
        title: title.trim(),
        desc: desc.trim(),
        detailedDesc: detailedDesc.trim() || undefined,
        categories: selectedCategories,
        gameType,
        engine,
        version: version || '1.0.0',
        supportedControls,
        orientation,
        thumbnailUrl: thumbnailUrl.trim() || undefined,
        entryPoint: finalEntryPoint,
        packageZipName: zipFile ? zipFile.name : undefined,
        uploadMethod: uploadMode === 'code' ? 'raw_code' : uploadMode,
        htmlContent: finalHtmlContent,
        codeBundle: finalHtmlContent,
        embedUrl: finalEmbedUrl,
      });

      // Also persist to client-side storage for immediate playtesting
      if (finalHtmlContent || finalEmbedUrl) {
        await saveGameBundleToStorage('indie-' + submission.id, {
          htmlContent: finalHtmlContent,
          embedUrl: finalEmbedUrl,
          entryPoint: finalEntryPoint,
          packageZipName: zipFile ? zipFile.name : undefined,
        });
      }

      clearInterval(timer);
      setUploadProgress(100);
      setSubmittedId(submission.id);
      sound.playLaunch();
      setStep(4);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Submission failed';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewSource = getActivePreviewSrc();

  return (
    <div className="submit-page-container">
      {/* Header */}
      <div className="submit-header-card">
        <span className="submit-badge">COMMUNITY INDIE DEVELOPER PORTAL</span>
        <h1 className="submit-title">Submit Any Game to NOVA</h1>
        <p className="submit-lead">
          Share your game with thousands of browser players. Supports Godot, Unity WebGL, Phaser, Three.js, Canvas, single HTML files, or itch.io embeds.
        </p>

        {/* Multi-Step Wizard Progress */}
        <div className="wizard-steps-bar">
          <div className={`wizard-step ${step >= 1 ? 'active' : ''}`}>
            <span className="step-num">1</span>
            <span className="step-text">Game Profile</span>
          </div>
          <div className="wizard-step-line" />
          <div className={`wizard-step ${step >= 2 ? 'active' : ''}`}>
            <span className="step-num">2</span>
            <span className="step-text">Developer Info</span>
          </div>
          <div className="wizard-step-line" />
          <div className={`wizard-step ${step >= 3 ? 'active' : ''}`}>
            <span className="step-num">3</span>
            <span className="step-text">Package & Playtest</span>
          </div>
        </div>
      </div>

      {errorMessage && <div className="auth-error-banner">{errorMessage}</div>}

      {/* Step 1: Game Profile */}
      {step === 1 && (
        <div className="submit-card">
          <h3 className="submit-card-heading">1. Game Metadata & Engine Profile</h3>
          
          <div className="submit-form-grid">
            <div className="form-group full">
              <label>Game Title *</label>
              <input
                type="text"
                className="field"
                placeholder="e.g. Neon Horizon 2049"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group full">
              <label>Short Pitch / Summary *</label>
              <textarea
                className="field"
                rows={2}
                placeholder="A high-octane 3D space flight arcade game..."
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                required
              />
            </div>

            <div className="form-group half">
              <label>Dimension *</label>
              <select
                className="field"
                value={gameType}
                onChange={(e) => {
                  const d = e.target.value as GameDimension;
                  setGameType(d);
                  if (d === '3d') {
                    setOrientation('landscape');
                    setSandboxRatio('landscape');
                  }
                }}
              >
                <option value="2d">2D Canvas / WebGL</option>
                <option value="3d">3D WebGL / Three.js</option>
              </select>
            </div>

            <div className="form-group half">
              <label>Game Engine *</label>
              <select
                className="field"
                value={engine}
                onChange={(e) => {
                  const eng = e.target.value as GameEngine;
                  setEngine(eng);
                  if (eng === 'threejs' || eng === 'babylon') {
                    setGameType('3d');
                    setOrientation('landscape');
                    setSandboxRatio('landscape');
                  }
                }}
              >
                <option value="canvas">HTML5 Canvas</option>
                <option value="threejs">Three.js</option>
                <option value="phaser">Phaser 3</option>
                <option value="babylon">Babylon.js</option>
                <option value="playcanvas">PlayCanvas</option>
                <option value="godot">Godot Web Export</option>
                <option value="unity">Unity WebGL Export</option>
                <option value="custom">Custom WebGL / DOM</option>
              </select>
            </div>

            <div className="form-group half">
              <label>Viewport Orientation *</label>
              <select
                className="field"
                value={orientation}
                onChange={(e) => {
                  const o = e.target.value as GameOrientation;
                  setOrientation(o);
                  setSandboxRatio(o === 'landscape' ? 'landscape' : 'portrait');
                }}
              >
                <option value="portrait">Portrait (9:16)</option>
                <option value="landscape">Landscape (16:9)</option>
                <option value="any">Responsive / Any</option>
              </select>
            </div>

            <div className="form-group half">
              <label>Release Version</label>
              <input
                type="text"
                className="field"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
              />
            </div>

            <div className="form-group full">
              <label>Categories (Select 1 or more) *</label>
              <div className="submit-category-chips">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`submit-chip ${selectedCategories.includes(c.id) ? 'active' : ''}`}
                    onClick={() => toggleCategory(c.id)}
                  >
                    <span>{c.icon}</span>
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group full">
              <label>Supported Inputs *</label>
              <div className="submit-category-chips">
                {(['keyboard', 'touch', 'mouse', 'gamepad'] as GameControl[]).map((ctrl) => (
                  <button
                    key={ctrl}
                    type="button"
                    className={`submit-chip ${supportedControls.includes(ctrl) ? 'active' : ''}`}
                    onClick={() => toggleControl(ctrl)}
                  >
                    {ctrl.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="submit-actions-row">
            <Link to="/indie" className="btn ghost">Cancel</Link>
            <button
              className="btn primary"
              onClick={() => {
                if (!title || !desc) {
                  setErrorMessage('Title and summary are required.');
                  return;
                }
                setErrorMessage(null);
                setStep(2);
              }}
            >
              Continue to Developer Info →
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Developer Info */}
      {step === 2 && (
        <div className="submit-card">
          <h3 className="submit-card-heading">2. Creator & Studio Information</h3>
          <div className="submit-form-grid">
            <div className="form-group half">
              <label>Developer / Creator Name *</label>
              <input
                type="text"
                className="field"
                placeholder="e.g. Alex Vance"
                value={devName}
                onChange={(e) => setDevName(e.target.value)}
                required
              />
            </div>

            <div className="form-group half">
              <label>Studio or Team Name (Optional)</label>
              <input
                type="text"
                className="field"
                placeholder="e.g. Cosmic Pixel Lab"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
              />
            </div>

            <div className="form-group half">
              <label>Contact Email (For approval notifications) *</label>
              <input
                type="email"
                className="field"
                placeholder="you@domain.com"
                value={devEmail}
                onChange={(e) => setDevEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group half">
              <label>Portfolio, itch.io or GitHub URL</label>
              <input
                type="url"
                className="field"
                placeholder="https://yourname.itch.io"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="submit-actions-row">
            <button className="btn ghost" onClick={() => setStep(1)}>← Back</button>
            <button
              className="btn primary"
              onClick={() => {
                if (!devName || !devEmail) {
                  setErrorMessage('Developer name and contact email are required.');
                  return;
                }
                setErrorMessage(null);
                setStep(3);
              }}
            >
              Continue to Package & Playtest →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Package Upload & Interactive Sandbox Playtest */}
      {step === 3 && (
        <div className="submit-card">
          <h3 className="submit-card-heading">3. Upload Game & Test Play in Sandbox</h3>
          <p className="text-xs muted mb-4">
            Upload your game using any format below. Test it directly in our live sandbox before submitting.
          </p>

          {/* Mode Selector Tabs */}
          <div className="ratio-selector mb-5">
            <button
              type="button"
              className={`ratio-btn ${uploadMode === 'zip' ? 'active' : ''}`}
              onClick={() => setUploadMode('zip')}
            >
              📦 ZIP Archive
            </button>
            <button
              type="button"
              className={`ratio-btn ${uploadMode === 'html' ? 'active' : ''}`}
              onClick={() => setUploadMode('html')}
            >
              📄 Standalone HTML
            </button>
            <button
              type="button"
              className={`ratio-btn ${uploadMode === 'embed_url' ? 'active' : ''}`}
              onClick={() => setUploadMode('embed_url')}
            >
              🔗 Web Game URL
            </button>
            <button
              type="button"
              className={`ratio-btn ${uploadMode === 'code' ? 'active' : ''}`}
              onClick={() => setUploadMode('code')}
            >
              ⚡ Code Playground
            </button>
          </div>

          {/* Format 1: ZIP Upload */}
          {uploadMode === 'zip' && (
            <div className="zip-dropzone-box">
              <div className="text-3xl mb-1">📦</div>
              <h4>Upload HTML5 / WebGL .zip Archive</h4>
              <p className="muted text-xs">
                Accepts Godot Web, Unity WebGL, Phaser, Three.js, or Canvas ZIP archives.
              </p>
              <input
                type="file"
                accept=".zip"
                className="mt-2 text-xs"
                onChange={(e) => e.target.files && handleZipSelection(e.target.files[0])}
              />

              {isProcessingZip && (
                <div className="mt-3 text-xs text-purple-300 flex items-center justify-center gap-2">
                  <span className="pulse-dot" />
                  <span>Inspecting archive and extracting virtual files…</span>
                </div>
              )}

              {zipBundle && (
                <div className="mt-3 text-xs text-emerald-400 font-semibold">
                  ✓ Ready for playtest: {zipBundle.files.length} files extracted (Entry: {zipBundle.entryPoint})
                </div>
              )}
            </div>
          )}

          {/* Format 2: Single HTML */}
          {uploadMode === 'html' && (
            <div className="zip-dropzone-box">
              <div className="text-3xl mb-1">📄</div>
              <h4>Upload Standalone .HTML Game</h4>
              <p className="muted text-xs">
                Upload any self-contained HTML5 Canvas, SVG, or WebGL game file.
              </p>
              <input
                type="file"
                accept=".html,.htm"
                className="mt-2 text-xs"
                onChange={(e) => e.target.files && handleHtmlSelection(e.target.files[0])}
              />

              {htmlBundle && (
                <div className="mt-3 text-xs text-emerald-400 font-semibold">
                  ✓ HTML Game loaded successfully ({Math.round(htmlBundle.htmlContent.length / 1024)} KB)
                </div>
              )}
            </div>
          )}

          {/* Format 3: External Embed URL */}
          {uploadMode === 'embed_url' && (
            <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-xl mb-4">
              <label className="text-xs font-semibold block mb-1">Playable Web Game URL</label>
              <input
                type="url"
                className="field"
                placeholder="https://yourname.itch.io/game or https://example.com/play"
                value={embedUrl}
                onChange={(e) => {
                  setEmbedUrl(e.target.value);
                  if (e.target.value.startsWith('http')) setPlaytestActive(true);
                }}
              />
              <p className="text-[11px] muted mt-1.5">
                Embed your game hosted on itch.io, GitHub Pages, Vercel, Netlify, or your personal server.
              </p>
            </div>
          )}

          {/* Format 4: Code Playground */}
          {uploadMode === 'code' && (
            <div className="p-4 bg-[var(--bg)] border border-[var(--line)] rounded-xl mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold">Or load starter template:</label>
                <div className="flex gap-1.5">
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
                rows={8}
                placeholder="Paste or write HTML5, CSS & JavaScript game code..."
                value={rawCode}
                onChange={(e) => {
                  setRawCode(e.target.value);
                  if (e.target.value.length > 20) setPlaytestActive(true);
                }}
              />
            </div>
          )}

          {/* Cover Art (Thumbnail) */}
          <div className="mt-5 p-4 bg-[var(--bg)] border border-[var(--line)] rounded-xl">
            <CoverArtPicker value={thumbnailUrl} onChange={setThumbnailUrl} />
          </div>

          {/* In-Wizard Playtest Sandbox */}
          <div className="mt-6 border border-[var(--line)] rounded-xl p-4 bg-[var(--panel)]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">🎮 Live Playtest Sandbox</span>
                <span className="text-xs muted">(Verify gameplay before sending)</span>
              </div>
              <div className="ratio-selector">
                <button
                  type="button"
                  className={`ratio-btn ${sandboxRatio === 'portrait' ? 'active' : ''}`}
                  onClick={() => setSandboxRatio('portrait')}
                >
                  9:16
                </button>
                <button
                  type="button"
                  className={`ratio-btn ${sandboxRatio === 'landscape' ? 'active' : ''}`}
                  onClick={() => setSandboxRatio('landscape')}
                >
                  16:9
                </button>
              </div>
            </div>

            <div className="admin-sandbox-wrapper" style={{ minHeight: '360px' }}>
              {previewSource && playtestActive ? (
                <div className={`sandbox-frame-container sandbox-${sandboxRatio}`}>
                  <iframe
                    title="Live Playtest Sandbox"
                    src={previewSource.src}
                    srcDoc={previewSource.srcDoc}
                    sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                    allow="fullscreen; autoplay; gamepad"
                    className="sandbox-iframe"
                  />
                </div>
              ) : (
                <div className="sandbox-empty-placeholder py-12">
                  <div className="text-3xl mb-1">🕹️</div>
                  <div className="font-bold text-sm">Sandbox Awaiting Game Source</div>
                  <p className="text-xs muted mt-1">
                    Upload your archive, file, or URL above to test play your game here.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Submission Summary */}
          <div className="submit-summary-box mt-6">
            <h4 className="font-semibold text-sm mb-2">Submission Summary:</h4>
            <div className="text-xs space-y-1 text-slate-300">
              <div><strong>Title:</strong> {title}</div>
              <div><strong>Dimension & Engine:</strong> {gameType.toUpperCase()} ({engine})</div>
              <div><strong>Creator / Studio:</strong> {devName} {teamName ? `(${teamName})` : ''}</div>
              <div><strong>Upload Method:</strong> {uploadMode.toUpperCase()}</div>
              <div><strong>Orientation:</strong> {orientation}</div>
            </div>
          </div>

          <div className="submit-actions-row mt-6">
            <button className="btn ghost" onClick={() => setStep(2)}>← Back</button>
            <button
              className="btn primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? `Submitting (${uploadProgress}%)…` : '🚀 Submit for Admin Review →'}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Success Confirmation */}
      {step === 4 && (
        <div className="submit-card text-center py-12">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto mb-4">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>

          <h2 className="text-2xl font-bold mb-2">Game Submitted Successfully!</h2>
          <p className="muted text-sm max-w-md mx-auto mb-6">
            Your game <strong>{title}</strong> has entered the NOVA Admin review queue (ID: <code>{submittedId}</code>).
            Our moderation team will review the build, verify sandboxing, and notify you at <strong>{devEmail}</strong> once approved.
          </p>

          <div className="flex gap-3 justify-center">
            <Link to="/indie" className="btn primary">
              Back to Indie Hub
            </Link>
            <Link to="/games" className="btn ghost">
              Browse All Games
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
