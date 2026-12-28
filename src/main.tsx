import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { WallpaperPlayerView } from './components/Scene3D/WallpaperPlayerView';
import { InteractiveWallpaperPayload } from './types/room';
import './index.css';

interface RootErrorBoundaryState {
  error: Error | null;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  RootErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): RootErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#F8F8FA',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            color: '#18181B',
            padding: '24px',
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              width: '100%',
              background: '#FFFFFF',
              border: '1px solid #ECECEF',
              borderRadius: '16px',
              padding: '28px',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.06)',
              textAlign: 'center',
            }}
          >
            <h2 style={{ margin: '0 0 10px', fontSize: '16px', fontWeight: 600 }}>
              渲染遇到问题
            </h2>
            <p
              style={{
                margin: '0 0 14px',
                fontSize: '13px',
                color: '#71717A',
                lineHeight: 1.6,
              }}
            >
              请确认当前环境支持 WebGL 渲染，或刷新重试。
            </p>
            <pre
              style={{
                margin: '0 0 18px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                fontSize: '12px',
                color: '#DC2626',
                textAlign: 'left',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {this.state.error.message || String(this.state.error)}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '9px 20px',
                border: 'none',
                borderRadius: '8px',
                background: '#18181B',
                color: '#FFFFFF',
                fontWeight: 500,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              重新加载
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const embeddedPayload = __WEB_BUILD__
  ? (
      window as unknown as {
        __ITAROOM_WALLPAPER_PAYLOAD__?: InteractiveWallpaperPayload;
      }
    ).__ITAROOM_WALLPAPER_PAYLOAD__
  : undefined;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      {embeddedPayload ? (
        <WallpaperPlayerView payload={embeddedPayload} />
      ) : (
        <App />
      )}
    </RootErrorBoundary>
  </React.StrictMode>
);
