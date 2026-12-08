import { Component } from 'react';
import Button from './Button';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[ErrorBoundary]', error);
  }

  handleReload = () => {
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-6 text-center">
          <img
            src="/logo%20icon.webp"
            alt="VAYEN STORE"
            className="h-14 w-14 rounded-xl object-contain"
          />
          <h1 className="mt-6 text-2xl font-bold text-forest">
            Something went wrong
          </h1>
          <p className="mt-2 max-w-md text-sm text-charcoal/75">
            We encountered an unexpected display error. Return to the storefront
            to continue shopping.
          </p>
          <div className="mt-6">
            <Button onClick={this.handleReload}>Return Home</Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
