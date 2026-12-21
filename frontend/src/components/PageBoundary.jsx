import { Component } from 'react'

export class PageBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <section className="card empty" role="alert">
          <h2>Page unavailable</h2>
          <p>Something went wrong while displaying this page.</p>
          <button className="btn-ghost" onClick={() => window.location.reload()}>Reload page</button>
        </section>
      )
    }
    return this.props.children
  }
}
