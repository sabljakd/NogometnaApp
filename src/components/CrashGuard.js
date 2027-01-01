import React from 'react';
import { withRouter } from 'react-router-dom';
import { clearCache } from '../utils/cache';

const TEXT = {
  hr: ['Nešto je puklo', 'Podaci su na sigurnom, samo se ova stranica nije prikazala. Pokušaj je osvježiti.', 'Osvježi stranicu', 'Početna'],
  en: ['Something broke', 'Your data is safe, this page just could not be shown. Try refreshing it.', 'Refresh the page', 'Home'],
};

// Umjesto praznog crnog ekrana kad se neka stranica sruši. Zapamćeni podaci
// se brišu, za slučaj da su oni uzrok.
class CrashGuard extends React.Component {
  constructor(props) {
    super(props);
    this.state = { crashed: false };
  }

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error, info) {
    console.error('Stranica se srušila:', error, info);
    clearCache();
  }

  componentDidUpdate(previous) {
    if (this.state.crashed && previous.location.pathname !== this.props.location.pathname) {
      this.setState({ crashed: false });
    }
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    const [title, body, refresh, home] = TEXT[this.props.language] || TEXT.hr;
    return (
      <div className="app-crash" role="alert" data-i18n-ready="">
        <h1>{title}</h1>
        <p>{body}</p>
        <div>
          <button type="button" onClick={() => window.location.reload()}>{refresh}</button>
          <a href={this.props.language === 'en' ? '/en' : '/'}>{home}</a>
        </div>
      </div>
    );
  }
}

export default withRouter(CrashGuard);
