import React from 'react';
import './importer.css';
import { NovelImporterProps, NovelImporterState, NovelManifest } from './interface';
import toast from 'react-hot-toast';
import { isElectron } from 'react-device-detect';

declare var window: any;

class NovelImporter extends React.Component<NovelImporterProps, NovelImporterState> {
  private statusPollTimer: any = null;

  constructor(props: NovelImporterProps) {
    super(props);
    this.state = {
      activeTab: 'new',
      importMode: 'url',
      inputUrl: '',
      searchKeyword: '',
      isSearching: false,
      searchResults: [],
      searchWarning: null,
      isInspecting: false,
      inspectResult: null,
      startChapter: 1,
      endChapter: 1,
      requestDelay: 1.2,
      jobState: null,
      savedNovels: [],
      selectedNovelForDetail: null,
      viewingChapterContent: null,
      storageBaseDir: 'D:\\Ebook\\Novel Reader',
      chapterAudio: null,
      selectedVoice: 'vi-VN-HoaiMyNeural',
      isGeneratingAudio: false,
    };
  }

  componentDidMount() {
    this.loadSavedNovels();
    this.loadStorageDir();
  }

  componentWillUnmount() {
    if (this.statusPollTimer) {
      clearInterval(this.statusPollTimer);
    }
  }

  loadStorageDir = async () => {
    if (!isElectron || !window.electronAPI) return;
    try {
      const res = await window.electronAPI.invoke('novel-get-storage-dir');
      if (res && res.success && res.data && res.data.baseDir) {
        this.setState({ storageBaseDir: res.data.baseDir });
      }
    } catch (e) {
      console.error('Error fetching storage directory:', e);
    }
  };

  handleChangeStorageDir = async () => {
    if (!isElectron || !window.electronAPI) return;
    try {
      const selectedPath = await window.electronAPI.invoke('select-path');
      if (selectedPath) {
        const res = await window.electronAPI.invoke('novel-set-storage-dir', selectedPath);
        if (res && res.success && res.data && res.data.baseDir) {
          this.setState({ storageBaseDir: res.data.baseDir });
          toast.success(`Download location changed to:\n${res.data.baseDir}`);
          this.loadSavedNovels();
        } else {
          toast.error(`Failed to update directory: ${res?.error || 'Unknown error'}`);
        }
      }
    } catch (err: any) {
      toast.error(`Error choosing directory: ${err.message}`);
    }
  };

  handleResetStorageDir = async () => {
    if (!isElectron || !window.electronAPI) return;
    try {
      const defaultDir = 'D:\\Ebook\\Novel Reader';
      const res = await window.electronAPI.invoke('novel-set-storage-dir', defaultDir);
      if (res && res.success && res.data && res.data.baseDir) {
        this.setState({ storageBaseDir: res.data.baseDir });
        toast.success(`Reset download location to:\n${res.data.baseDir}`);
        this.loadSavedNovels();
      }
    } catch (err: any) {
      toast.error(`Error resetting directory: ${err.message}`);
    }
  };

  loadSavedNovels = async () => {
    if (!isElectron || !window.electronAPI) return;
    try {
      const res = await window.electronAPI.invoke('novel-get-saved-jobs');
      if (res && res.success && Array.isArray(res.data)) {
        this.setState({ savedNovels: res.data });
      }
    } catch (err: any) {
      console.error('Error fetching saved novels:', err);
    }
  };

  handleSelectSearchResult = (url: string) => {
    this.setState({ inputUrl: url, importMode: 'url' }, () => {
      this.handleInspect();
    });
  };

  handleSearch = async () => {
    const { searchKeyword } = this.state;
    if (!searchKeyword || !searchKeyword.trim()) {
      toast.error('Vui lòng nhập tên tác phẩm cần tìm');
      return;
    }
    if (!isElectron || !window.electronAPI) {
      toast.error('Chức năng tìm kiếm chỉ khả dụng trên ứng dụng Novel Reader');
      return;
    }
    this.setState({ isSearching: true, searchWarning: null, searchResults: [] });
    try {
      const res = await window.electronAPI.invoke('novel-omni-search', { keyword: searchKeyword.trim() });
      if (res && res.success) {
        const results = res.results || [];
        const isAllLow = results.length > 0 && results.every((r: any) => (r.confidence || 0) < 0.5);
        this.setState({
          searchResults: results,
          searchWarning: isAllLow
            ? 'Tất cả kết quả tìm kiếm có độ tin cậy thấp (< 0.5 điểm). Vui lòng kiểm tra kỹ hoặc nhập trực tiếp URL chính xác.'
            : null,
          isSearching: false,
        });
        if (results.length === 0) {
          toast('Không tìm thấy kết quả phù hợp cho từ khóa này', { icon: '🔍' });
        }
      } else {
        this.setState({
          isSearching: false,
          searchWarning: res?.error || 'Không thể tìm kiếm lúc này. Vui lòng thử lại.',
        });
      }
    } catch (err: any) {
      this.setState({
        isSearching: false,
        searchWarning: err?.message || 'Lỗi khi thực hiện tìm kiếm',
      });
    }
  };

  handleInspect = async () => {
    const url = this.state.inputUrl.trim();
    if (!url) {
      toast.error('Please enter a story or novel URL');
      return;
    }

    if (!isElectron || !window.electronAPI) {
      toast.error('Data importer requires Electron desktop environment');
      return;
    }

    this.setState({ isInspecting: true });
    try {
      const res = await window.electronAPI.invoke('novel-inspect', url);
      if (res && res.success) {
        const data = res.data;
        const total = data.totalChapters || data.chapters.length || 1;
        this.setState({
          inspectResult: data,
          startChapter: 1,
          endChapter: Math.min(total, 5), // Default to first 5 or total
          isInspecting: false
        });
        toast.success(`Found novel: ${data.title} (${total} chapters)`);
        this.loadSavedNovels();
      } else {
        toast.error(`Inspect failed: ${res.error}`);
        this.setState({ isInspecting: false });
      }
    } catch (err: any) {
      toast.error(`Inspect error: ${err.message}`);
      this.setState({ isInspecting: false });
    }
  };

  handleFetchSingleChapter = async (chapIndex = 1) => {
    if (!isElectron || !window.electronAPI) return;
    const chapter = this.state.inspectResult?.chapters?.find((item: any) => item.index === chapIndex);
    if (!chapter?.url) {
      toast.error(`Chapter ${chapIndex} is not available. Inspect the novel first.`);
      return;
    }

    toast.loading(`Fetching Chapter ${chapIndex}...`, { id: 'single_chap' });
    try {
      const res = await window.electronAPI.invoke('novel-fetch-chapter', {
        url: chapter.url,
        index: chapIndex
      });

      if (res && res.success) {
        toast.success(`Chapter ${chapIndex} downloaded successfully!`, { id: 'single_chap' });
        this.loadSavedNovels();
        // Update local inspect result if any
        if (this.state.inspectResult && this.state.inspectResult.chapters) {
          const updated = { ...this.state.inspectResult };
          const chap = updated.chapters.find((c: any) => c.index === chapIndex);
          if (chap) chap.status = 'completed';
          this.setState({ inspectResult: updated });
        }
      } else {
        toast.error(`Fetch chapter failed: ${res.error}`, { id: 'single_chap' });
      }
    } catch (err: any) {
      toast.error(`Error: ${err.message}`, { id: 'single_chap' });
    }
  };

  handleStartDownload = async () => {
    if (!isElectron || !window.electronAPI) return;
    const { inspectResult, startChapter, endChapter, requestDelay } = this.state;
    if (!inspectResult) {
      toast.error('Please inspect the novel first');
      return;
    }

    const bookId = inspectResult.bookId;
    toast.loading('Starting download job...', { id: 'download_job' });

    try {
      const res = await window.electronAPI.invoke('novel-start-job', {
        bookId,
        startIdx: startChapter,
        endIdx: endChapter,
        delayMs: Math.round(requestDelay * 1000)
      });

      if (res && res.success) {
        toast.success('Download started', { id: 'download_job' });
        this.startStatusPolling(bookId);
      } else {
        toast.error(`Start failed: ${res.error}`, { id: 'download_job' });
      }
    } catch (err: any) {
      toast.error(`Error: ${err.message}`, { id: 'download_job' });
    }
  };

  handlePause = async () => {
    if (!this.state.inspectResult) return;
    const bookId = this.state.inspectResult.bookId;
    try {
      const res = await window.electronAPI.invoke('novel-pause-job', bookId);
      if (res && res.success) {
        toast.success('Download paused');
        this.checkJobStatus(bookId);
      }
    } catch (err: any) {
      toast.error(`Pause error: ${err.message}`);
    }
  };

  handleResume = async () => {
    if (!this.state.inspectResult) return;
    const bookId = this.state.inspectResult.bookId;
    try {
      const res = await window.electronAPI.invoke('novel-resume-job', {
        bookId,
        delayMs: Math.round(this.state.requestDelay * 1000)
      });
      if (res && res.success) {
        toast.success('Download resumed');
        this.startStatusPolling(bookId);
      }
    } catch (err: any) {
      toast.error(`Resume error: ${err.message}`);
    }
  };

  startStatusPolling = (bookId: string) => {
    if (this.statusPollTimer) clearInterval(this.statusPollTimer);
    this.checkJobStatus(bookId);
    this.statusPollTimer = setInterval(() => {
      this.checkJobStatus(bookId);
    }, 1500);
  };

  checkJobStatus = async (bookId: string) => {
    if (!isElectron || !window.electronAPI) return;
    try {
      const res = await window.electronAPI.invoke('novel-job-status', bookId);
      if (res && res.success && res.data) {
        this.setState({ jobState: res.data });
        if (res.data.status === 'completed' || res.data.status === 'error' || res.data.status === 'paused' || res.data.status === 'blocked') {
          if (res.data.status === 'completed') {
            const baseDir = this.state.storageBaseDir || 'D:\\Ebook\\Novel Reader';
            const savedPath = `${baseDir}\\${bookId}`;
            toast.success(`Completed ${res.data.completed} chapters! Saved to: ${savedPath}`, {
              duration: 6000
            });
          }
          if (this.statusPollTimer && res.data.status !== 'downloading') {
            clearInterval(this.statusPollTimer);
            this.statusPollTimer = null;
          }
          this.loadSavedNovels();
        }
      }
    } catch (e) {
      console.error('Status poll error:', e);
    }
  };

  handleViewChapter = async (bookId: string, index: number) => {
    if (!isElectron || !window.electronAPI) return;
    try {
      const res = await window.electronAPI.invoke('novel-get-chapter-content', {
        bookId,
        chapterIndex: index
      });
      if (res && res.success && res.data) {
        this.setState({
          viewingChapterContent: { ...res.data, bookId, index },
          chapterAudio: null
        });
        this.checkChapterAudio(bookId, index, this.state.selectedVoice || 'vi-VN-HoaiMyNeural');
      } else {
        toast.error('Chapter not found on disk');
      }
    } catch (err: any) {
      toast.error(`Error: ${err.message}`);
    }
  };

  checkChapterAudio = async (bookId: string, index: number, voice: string) => {
    if (!isElectron || !window.electronAPI) return;
    try {
      const res = await window.electronAPI.invoke('novel-get-chapter-audio', {
        bookId,
        chapterIndex: index,
        voice
      });
      if (res && res.success && res.data) {
        this.setState({ chapterAudio: res.data });
      }
    } catch (err: any) {
      console.error('Failed to check chapter audio:', err);
    }
  };

  handleGenerateChapterAudio = async () => {
    const { viewingChapterContent, selectedVoice } = this.state;
    if (!viewingChapterContent || !isElectron || !window.electronAPI) return;
    const voice = selectedVoice || 'vi-VN-HoaiMyNeural';
    this.setState({ isGeneratingAudio: true });
    let voiceLabel = 'Hoài Mỹ';
    if (voice.includes('NamMinh')) voiceLabel = 'Nam Minh';
    else if (voice.includes('Jenny')) voiceLabel = 'Jenny (EN)';
    else if (voice.includes('Guy')) voiceLabel = 'Guy (EN)';
    toast.loading(`Đang tạo audio (${voiceLabel})...`, { id: 'tts_generate' });
    try {
      const res = await window.electronAPI.invoke('novel-generate-chapter-audio', {
        bookId: viewingChapterContent.bookId,
        chapterIndex: viewingChapterContent.index,
        voice
      });
      if (res && res.success && res.data) {
        toast.success(`Tạo audio thành công: ${(res.data.sizeBytes / (1024 * 1024)).toFixed(1)} MB`, { id: 'tts_generate' });
        this.setState({
          chapterAudio: {
            exists: true,
            dataUrl: res.data.dataUrl,
            fileName: res.data.fileName,
            size: res.data.sizeBytes,
            durationSec: res.data.durationSec,
            voice
          }
        });
      } else {
        toast.error(`Tạo audio thất bại: ${res.error || 'Lỗi không xác định'}`, { id: 'tts_generate' });
      }
    } catch (err: any) {
      toast.error(`Lỗi: ${err.message}`, { id: 'tts_generate' });
    } finally {
      this.setState({ isGeneratingAudio: false });
    }
  };

  handleChangeVoice = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newVoice = e.target.value;
    this.setState({ selectedVoice: newVoice });
    const { viewingChapterContent } = this.state;
    if (viewingChapterContent) {
      this.checkChapterAudio(viewingChapterContent.bookId, viewingChapterContent.index, newVoice);
    }
  };

  handleExportEpub = async (bookId: string) => {
    if (!isElectron || !window.electronAPI) return;
    toast.loading('Exporting EPUB...', { id: 'export_epub' });
    try {
      const res = await window.electronAPI.invoke('novel-export-epub', bookId);
      if (res && res.success) {
        toast.success(`EPUB exported: ${(res.data.sizeBytes / 1024).toFixed(1)} KB`, { id: 'export_epub' });
      } else {
        toast.error(`Export failed: ${res.error}`, { id: 'export_epub' });
      }
    } catch (err: any) {
      toast.error(`Error: ${err.message}`, { id: 'export_epub' });
    }
  };

  handleUpdateChapters = async (bookId: string) => {
    if (!isElectron || !window.electronAPI) return;
    const novel = this.state.savedNovels.find((n) => n.bookId === bookId);
    const confirmUpdate = window.confirm(
      `Update chapters for "${novel?.title || bookId}" into Library?\nExisting bookmarks and reading progress will be preserved.`
    );
    if (!confirmUpdate) return;

    toast.loading('Updating chapters in Library...', { id: 'update_lib' });
    try {
      const res = await window.electronAPI.invoke('novel-update-library-book', bookId);
      if (res && res.success) {
        if (res.data?.noNewChapters) {
          toast(res.data.message || 'Book is already up to date.', { id: 'update_lib', icon: 'ℹ️' });
        } else {
          toast.success(
            `"${res.data.bookName}" updated! (${res.data.totalChapters} chapters now in Library)`,
            { id: 'update_lib' }
          );
        }
        this.loadSavedNovels();
      } else {
        toast.error(`Update failed: ${res.error}`, { id: 'update_lib', duration: 4000 });
      }
    } catch (err: any) {
      toast.error(`Error: ${err.message}`, { id: 'update_lib' });
    }
  };

  handleOpenExternal = async (url: string) => {
    if (!url) return;
    if (isElectron && window.electronAPI) {
      try {
        await window.electronAPI.invoke('open-external', url);
      } catch (e: any) {
        toast.error(`Could not open link: ${e.message}`);
      }
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  handleImportToLibrary = async (bookId: string) => {
    if (!isElectron || !window.electronAPI) return;
    toast.loading('Importing EPUB into Library...', { id: 'import_lib' });
    try {
      const res = await window.electronAPI.invoke('novel-import-to-library', bookId);
      if (res && res.success) {
        toast.success(`"${res.data.bookRecord.name}" added to Library!`, { id: 'import_lib' });
        this.loadSavedNovels();
      } else {
        toast.error(`Import failed: ${res.error}`, { id: 'import_lib' });
      }
    } catch (err: any) {
      toast.error(`Error: ${err.message}`, { id: 'import_lib' });
    }
  };

  handleOpenFolder = async (bookId?: string) => {
    if (!isElectron || !window.electronAPI) return;
    try {
      const res = await window.electronAPI.invoke('novel-open-folder', bookId);
      if (res && res.success) {
        toast.success(`Opened folder: ${res.data?.path || 'Storage location'}`);
      } else {
        toast.error(`Could not open folder: ${res?.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      toast.error(`Error opening folder: ${err.message}`);
    }
  };

  render() {
    const {
      activeTab,
      importMode,
      inputUrl,
      searchKeyword,
      isSearching,
      searchResults,
      searchWarning,
      isInspecting,
      inspectResult,
      startChapter,
      endChapter,
      requestDelay,
      jobState,
      savedNovels,
      viewingChapterContent,
      chapterAudio,
      selectedVoice,
      isGeneratingAudio
    } = this.state;
    const isCollapsed = this.props.isCollapsed;

    return (
      <div className={`novel-importer-container ${isCollapsed ? 'novel-importer-collapsed' : ''}`}>
        {/* Header Bar */}
        <div className="importer-title-bar">
          <div className="importer-title">
            <span className="icon-download" style={{ fontSize: '24px' }}></span>
            <span>Data Importer</span>
          </div>

          <div className="importer-tabs">
            <button
              className={`importer-tab-btn ${activeTab === 'new' ? 'active' : ''}`}
              onClick={() => this.setState({ activeTab: 'new' })}
            >
              New Import Job
            </button>
            <button
              className={`importer-tab-btn ${activeTab === 'saved' ? 'active' : ''}`}
              onClick={() => {
                this.setState({ activeTab: 'saved' });
                this.loadSavedNovels();
              }}
            >
              Downloaded Novels ({savedNovels.length})
            </button>
          </div>
        </div>

        {/* Storage Location Bar */}
        <div className="importer-download-location-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '260px' }}>
            <span className="importer-download-location-label">
              💾 Download Location:
            </span>
            <code className="importer-download-location-code">
              {this.state.storageBaseDir || 'D:\\Ebook\\Novel Reader'}
            </code>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              className="importer-btn-secondary"
              style={{ padding: '4px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
              onClick={this.handleChangeStorageDir}
              title="Choose a custom folder to save downloaded novels"
            >
              📂 Change Folder
            </button>
            <button
              className="importer-btn-secondary"
              style={{ padding: '4px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
              onClick={() => this.handleOpenFolder()}
              title="Open storage folder in File Explorer"
            >
              ↗️ Open
            </button>
            {this.state.storageBaseDir && this.state.storageBaseDir !== 'D:\\Ebook\\Novel Reader' && (
              <button
                className="importer-btn-secondary"
                style={{ padding: '4px 8px', fontSize: '12px', color: '#ff4d4f' }}
                onClick={this.handleResetStorageDir}
                title="Reset to default: D:\Ebook\Novel Reader"
              >
                Reset Default
              </button>
            )}
          </div>
        </div>

        {activeTab === 'new' ? (
          <>
            {/* Input card with Mode Switcher */}
            <div className="importer-card">
              <div className="importer-mode-switcher">
                <button
                  type="button"
                  className={`importer-mode-btn ${importMode === 'url' ? 'active' : ''}`}
                  onClick={() => this.setState({ importMode: 'url' })}
                >
                  <span className="icon-link"></span> Nhập URL
                </button>
                <button
                  type="button"
                  className={`importer-mode-btn ${importMode === 'search' ? 'active' : ''}`}
                  onClick={() => this.setState({ importMode: 'search' })}
                >
                  <span className="icon-search"></span> Tìm kiếm keyword
                </button>
              </div>

              {importMode === 'url' ? (
                <>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#666', marginBottom: '8px' }}>
                    Story / Novel URL or Chapter URL:
                  </label>
                  <div className="importer-input-group">
                    <input
                      type="text"
                      className="importer-input"
                      placeholder="Nhập URL (Ex:https://archiveofourown.org/works/94243666/chapters/253516006"
                      value={inputUrl}
                      onChange={(e) => this.setState({ inputUrl: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && this.handleInspect()}
                    />
                    <button
                      className="importer-btn-primary"
                      onClick={this.handleInspect}
                      disabled={isInspecting}
                    >
                      {isInspecting ? 'Inspecting...' : 'Inspect URL'}
                    </button>
                  </div>
                  <div style={{ fontSize: '12px', color: '#888', marginTop: '8px' }}>
                    Supported source adapters: <strong>DocLN (Light Novel), TruyenSac, Archive of Our Own (AO3), Wattpad, WordPress Madara, and generic web novel sites</strong> (sequential polite scraping with configurable delay).
                  </div>
                </>
              ) : (
                <>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#666', marginBottom: '8px' }}>
                    Tìm kiếm tác phẩm thông minh đa nguồn (Wattpad, AO3, Web):
                  </label>
                  <div className="importer-input-group">
                    <input
                      type="text"
                      className="importer-input"
                      placeholder="Nhập tên tác phẩm( Ex: Harry Potter and the Order of the Phoenix"
                      value={searchKeyword}
                      onChange={(e) => this.setState({ searchKeyword: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && this.handleSearch()}
                    />
                    <button
                      className="importer-btn-primary"
                      onClick={this.handleSearch}
                      disabled={isSearching}
                    >
                      {isSearching ? 'Đang tìm...' : 'Tìm kiếm'}
                    </button>
                  </div>
                  <div style={{ fontSize: '12px', color: '#888', marginTop: '8px' }}>
                    Thứ tự ưu tiên: <strong>Wattpad → AO3 → Các web đã từng tải → Tìm kiếm Web an toàn</strong>.
                  </div>

                  {searchWarning && (
                    <div className="search-warning-banner">
                      <span className="icon-alert-triangle" style={{ fontSize: '16px' }}></span>
                      <span>{searchWarning}</span>
                    </div>
                  )}

                  {searchResults && searchResults.length > 0 && (
                    <div className="importer-search-list">
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#666', marginTop: '6px' }}>
                        Top kết quả đề xuất ({searchResults.length}):
                      </div>
                      {searchResults.map((item, idx) => {
                        const conf = item.confidence || 0;
                        const badgeClass = conf >= 0.8 ? 'high' : conf >= 0.5 ? 'medium' : 'low';
                        const scoreText = (conf * 10).toFixed(1) + ' / 10';
                        return (
                          <div key={idx} className="importer-search-item">
                            <div className="search-item-info">
                              <div className="search-item-title-row">
                                <span className={`confidence-badge ${badgeClass}`} title={`Độ tin cậy: ${(conf * 100).toFixed(0)}%`}>
                                  {scoreText}
                                </span>
                                <span className="search-item-title" title={item.title}>{item.title}</span>
                              </div>
                              <div className="search-item-meta">
                                <span>Nguồn: <strong>{item.source}</strong></span>
                                {item.author && <span>Tác giả: <strong>{item.author}</strong></span>}
                              </div>
                              {item.snippet && <div className="search-item-snippet">{item.snippet}</div>}
                            </div>
                            <button
                              className="importer-btn-primary"
                              style={{ padding: '6px 14px', fontSize: '12px', whiteSpace: 'nowrap' }}
                              onClick={() => this.handleSelectSearchResult(item.url)}
                            >
                              Tải truyện này
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Novel Info Preview */}
            {inspectResult && (
              <div className="importer-card">
                <div className="importer-novel-preview">
                  {inspectResult.cover && (
                    <img src={inspectResult.cover} alt="Cover" className="importer-cover" />
                  )}
                  <div className="importer-preview-meta">
                    <div className="importer-preview-title">{inspectResult.title}</div>
                    <div className="importer-preview-author">Author: <strong>{inspectResult.author || 'Unknown'}</strong></div>
                    <div className="importer-preview-author">
                      Total Chapters: <strong>{inspectResult.totalChapters || inspectResult.chapters.length}</strong>
                    </div>
                    {inspectResult.description && (
                      <div className="importer-preview-desc">{inspectResult.description}</div>
                    )}
                  </div>
                </div>

                {/* Range and Actions */}
                <div className="importer-controls-grid">
                  <div className="importer-control-item">
                    <label>From Chapter</label>
                    <input
                      type="number"
                      min={1}
                      max={inspectResult.totalChapters || 1000}
                      value={startChapter}
                      onChange={(e) => this.setState({ startChapter: parseInt(e.target.value, 10) || 1 })}
                    />
                  </div>
                  <div className="importer-control-item">
                    <label>To Chapter</label>
                    <input
                      type="number"
                      min={startChapter}
                      max={inspectResult.totalChapters || 1000}
                      value={endChapter}
                      onChange={(e) => this.setState({ endChapter: parseInt(e.target.value, 10) || startChapter })}
                    />
                  </div>
                  <div className="importer-control-item">
                    <label>Request Delay (seconds)</label>
                    <input
                      type="number"
                      step={0.1}
                      min={1.0}
                      max={5.0}
                      value={requestDelay}
                      onChange={(e) => this.setState({ requestDelay: parseFloat(e.target.value) || 1.2 })}
                    />
                  </div>
                </div>

                <div className="importer-actions-bar">
                  <button
                    className="importer-btn-secondary"
                    onClick={() => this.handleFetchSingleChapter(1)}
                  >
                    Fetch Chapter 1 (Test)
                  </button>
                  <button
                    className="importer-btn-primary"
                    onClick={this.handleStartDownload}
                    disabled={Boolean(jobState && jobState.status === 'downloading')}
                  >
                    Start Download Range
                  </button>
                  {jobState && jobState.status === 'downloading' && (
                    <button className="importer-btn-secondary" onClick={this.handlePause}>
                      Pause
                    </button>
                  )}
                  {jobState && jobState.status === 'paused' && (
                    <button className="importer-btn-primary" onClick={this.handleResume}>
                      Resume
                    </button>
                  )}
                </div>

                {/* Progress / Status Box */}
                {jobState && (
                  <div className="importer-progress-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={`importer-status-badge status-${jobState.status}`}>
                        {jobState.status}
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 600 }}>
                        {jobState.completed} / {jobState.total} chapters completed
                      </span>
                    </div>

                    <div className="importer-progress-bar-bg">
                      <div
                        className="importer-progress-bar-fill"
                        style={{
                          width: `${jobState.total > 0 ? (jobState.completed / jobState.total) * 100 : 0}%`
                        }}
                      ></div>
                    </div>

                    {jobState.currentChapterTitle && (
                      <div style={{ fontSize: '13px', color: '#666' }}>
                        Current Chapter: {jobState.currentChapterTitle}
                      </div>
                    )}
                    {jobState.error && (
                      <div style={{ fontSize: '13px', color: '#ff4d4f', marginTop: '6px' }}>
                        Error: {jobState.error}
                      </div>
                    )}
                    <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ fontSize: '12px', color: '#666' }}>
                        <strong>Storage:</strong> <code style={{ userSelect: 'all', background: '#f5f5f5', padding: '2px 5px', borderRadius: '4px' }}>{`${this.state.storageBaseDir || 'D:\\Ebook\\Novel Reader'}\\${inspectResult.bookId}`}</code>
                      </div>
                      <button
                        className="importer-btn-secondary"
                        style={{ padding: '3px 10px', fontSize: '12px', height: '26px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => this.handleOpenFolder(inspectResult.bookId)}
                      >
                        📂 Open Storage Folder
                      </button>
                    </div>
                  </div>
                )}

                {/* Chapter List Preview */}
                <div style={{ marginTop: '20px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                    Chapter List Preview ({inspectResult.chapters ? inspectResult.chapters.length : 0})
                  </div>
                  <div className="importer-chapter-list">
                    {(inspectResult.chapters || []).slice(0, 50).map((chap: any) => (
                      <div key={chap.index} className="importer-chapter-row">
                        <span>
                          <strong>#{chap.index}</strong> {chap.title}
                        </span>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <span className={`importer-status-badge status-${chap.status || 'pending'}`}>
                            {chap.status || 'pending'}
                          </span>
                          {chap.status === 'completed' && (
                            <button
                              className="importer-btn-secondary"
                              style={{ padding: '2px 8px', height: '24px', fontSize: '11px' }}
                              onClick={() => this.handleViewChapter(inspectResult.bookId, chap.index)}
                            >
                              View
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          /* Downloaded Novels Tab */
          <div className="saved-novels-grid">
            {savedNovels.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#999', gridColumn: '1 / -1' }}>
                No downloaded novels found in <code>D:\Ebook\Novel Reader\</code> yet.
              </div>
            ) : (
              savedNovels.map((novel) => (
                <div key={novel.bookId} className="saved-novel-card">
                  <div className="saved-novel-header">
                    {novel.cover ? (
                      <img src={novel.cover} alt="Cover" style={{ width: '60px', height: '80px', objectFit: 'cover', borderRadius: '4px' }} />
                    ) : (
                      <div style={{ width: '60px', height: '80px', background: '#eee', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <span className="icon-bookshelf" style={{ fontSize: '24px', color: '#aaa' }}></span>
                      </div>
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-color, #222)' }}>{novel.title}</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-weak, #666)', marginTop: '2px' }}>Author: {novel.author}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-weak, #888)', marginTop: '4px' }}>
                        Downloaded: <strong>{novel.totalDownloaded || (novel.chapters ? novel.chapters.filter(c => c.status === 'completed').length : 0)}</strong> chapters
                      </div>
                      <div className="saved-novel-src">
                        <span className="saved-novel-src-label">SRC</span>
                        {novel.url && /^https?:\/\//i.test(novel.url) ? (
                          <a
                            className="saved-novel-src-link"
                            href={novel.url}
                            title={novel.url}
                            onClick={(e) => {
                              e.preventDefault();
                              this.handleOpenExternal(novel.url);
                            }}
                          >
                            {novel.url}
                          </a>
                        ) : (
                          <span className="saved-novel-src-empty">Source unavailable</span>
                        )}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-weak, #aaa)', marginTop: '4px' }}>
                        Updated: {new Date(novel.updatedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="saved-novel-actions">
                    <button
                      className="importer-btn-secondary"
                      title="Open data folder in File Explorer"
                      onClick={() => this.handleOpenFolder(novel.bookId)}
                    >
                      📂 Open Folder
                    </button>
                    <button
                      className="importer-btn-secondary"
                      onClick={() => this.handleViewChapter(novel.bookId, 1)}
                    >
                      Read Ch. 1
                    </button>
                    <button
                      className="importer-btn-secondary"
                      style={{ borderColor: '#722ed1', color: '#722ed1' }}
                      title="Nghe audio hoặc đọc Chương 1"
                      onClick={() => this.handleViewChapter(novel.bookId, 1)}
                    >
                      🎧 Audio Ch. 1
                    </button>
                    <button
                      className="importer-btn-secondary"
                      style={{ background: '#fa8c16', color: '#fff', borderColor: '#fa8c16' }}
                      title="Update newly downloaded chapters into existing Library book"
                      onClick={() => this.handleUpdateChapters(novel.bookId)}
                    >
                      🔄 Update Chapters
                    </button>
                    <button
                      className="importer-btn-secondary"
                      style={{ background: '#52c41a', color: '#fff', borderColor: '#52c41a' }}
                      onClick={() => this.handleImportToLibrary(novel.bookId)}
                    >
                      Add to Library
                    </button>
                    <button
                      className="importer-btn-primary"
                      onClick={() => {
                        this.setState({
                          activeTab: 'new',
                          inputUrl: novel.url,
                          inspectResult: novel,
                          startChapter: (novel.totalDownloaded || 1) + 1,
                          endChapter: novel.totalChapters || 10
                        });
                      }}
                    >
                      Continue
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* View Chapter Modal */}
        {viewingChapterContent && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999
            }}
            onClick={() => this.setState({ viewingChapterContent: null, chapterAudio: null })}
          >
            <div
              style={{
                width: '760px',
                maxHeight: '85vh',
                backgroundColor: 'var(--panel-bg, #ffffff)',
                borderRadius: '12px',
                padding: '24px',
                overflowY: 'auto',
                boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
                color: 'var(--text-color, #333)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--divider, #eee)', paddingBottom: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--link-color, #1890ff)' }}>
                  {viewingChapterContent.title}
                </h3>
                <button
                  className="importer-btn-secondary"
                  onClick={() => this.setState({ viewingChapterContent: null, chapterAudio: null })}
                >
                  Close
                </button>
              </div>

              {/* Audio Toolbar */}
              <div className="importer-chapter-audio-toolbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', width: '100%' }}>
                  <span style={{ fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    🎧 Giọng đọc:
                  </span>
                  <select
                    className="importer-voice-select"
                    value={selectedVoice}
                    onChange={this.handleChangeVoice}
                    disabled={isGeneratingAudio}
                  >
                    <option value="vi-VN-HoaiMyNeural">Hoài Mỹ (Nữ - Tiếng Việt)</option>
                    <option value="vi-VN-NamMinhNeural">Nam Minh (Nam - Tiếng Việt)</option>
                    <option value="en-US-JennyNeural">Jenny (Nữ - English US)</option>
                    <option value="en-US-GuyNeural">Guy (Nam - English US)</option>
                  </select>

                  {chapterAudio && chapterAudio.exists ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '300px' }}>
                      <audio
                        controls
                        src={chapterAudio.dataUrl}
                        style={{ height: '34px', flex: 1 }}
                      />
                      <span style={{ fontSize: '11px', color: 'var(--text-weak, #888)', whiteSpace: 'nowrap' }}>
                        {chapterAudio.size ? `${(chapterAudio.size / (1024 * 1024)).toFixed(1)} MB` : ''}
                      </span>
                    </div>
                  ) : (
                    <button
                      className="importer-btn-primary"
                      style={{ padding: '6px 16px', fontSize: '13px', background: '#722ed1', borderColor: '#722ed1' }}
                      onClick={this.handleGenerateChapterAudio}
                      disabled={isGeneratingAudio}
                    >
                      {isGeneratingAudio ? '⏳ Đang tổng hợp audio...' : `⚡ Tạo Audio (${selectedVoice?.includes('NamMinh') ? 'Nam Minh' : selectedVoice?.includes('Jenny') ? 'Jenny' : selectedVoice?.includes('Guy') ? 'Guy' : 'Hoài Mỹ'})`}
                    </button>
                  )}
                </div>
              </div>

              <div style={{ fontSize: '12px', color: 'var(--text-weak, #888)', margin: '14px 0 16px 0' }}>
                {viewingChapterContent.charCount} characters | Checksum: {viewingChapterContent.checksum}
              </div>
              <div
                style={{ fontSize: '15px', lineHeight: '1.7', whiteSpace: 'normal' }}
                dangerouslySetInnerHTML={{ __html: viewingChapterContent.contentHtml }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default NovelImporter;
