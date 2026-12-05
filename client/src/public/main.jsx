import { Component } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/v2/tokens.css';
import '../styles/v2/base.css';
import '../styles/v2/components.css';
import '../styles/v2/sections.css';
import '../styles/v2/layout.css';
import '../styles/v2/motion.css';
import { forceHideLoader } from './lib/loader.js';
import { PublicApp } from './PublicApp.jsx';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err) {
    console.error('[public] unhandled render error:', err);
    forceHideLoader();
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{ padding: '48px 24px', textAlign: 'center' }}>
          <p>Something went wrong while loading the page. Please refresh.</p>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <PublicApp />
  </ErrorBoundary>,
);
