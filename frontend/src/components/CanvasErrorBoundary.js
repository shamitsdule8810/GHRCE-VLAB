import React from 'react';

// react-three-fiber's Canvas can throw during WebGL context creation.
// A normal try/catch won't catch render-phase errors in React — only an
// error boundary can. This stops that error from crashing the whole page.
export default class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.warn('3D canvas failed to render, showing fallback:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}