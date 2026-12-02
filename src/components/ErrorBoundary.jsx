import { Component } from 'react';

// Last line of defence so an unexpected error shows a message instead of a blank screen.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page center">
        <div className="panel error-panel">
          <h2>Something went wrong</h2>
          <p>{String(this.state.error?.message || this.state.error)}</p>
          <div className="row">
            <button className="btn" onClick={() => this.setState({ error: null })}>
              Try again
            </button>
            <button
              className="btn"
              onClick={() => {
                window.location.hash = '#/';
                this.setState({ error: null });
              }}
            >
              Back to setup
            </button>
          </div>
        </div>
      </div>
    );
  }
}
