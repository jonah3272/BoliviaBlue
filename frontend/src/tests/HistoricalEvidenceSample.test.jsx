import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import HistoricalEvidenceSample from '../components/HistoricalEvidenceSample';
import { historicalEvidenceSample } from '../data/historicalEvidenceSample';
import { renderHistoricalEvidenceSample } from '../../../seo/dataDocumentationSeo';

afterEach(cleanup);

describe('historical evidence, browser and initial HTML parity', () => {
  for (const language of ['es', 'en']) {
    it(`renders the same seven cited observations in ${language}`, () => {
      const { container } = render(<HistoricalEvidenceSample language={language} />);
      const model = historicalEvidenceSample(language);
      const initial = new DOMParser().parseFromString(renderHistoricalEvidenceSample(language), 'text/html');
      const projectRows = root => [...root.querySelectorAll('tbody tr')].map(row => ({
        sha256: row.getAttribute('data-edition-sha256'),
        date: row.querySelector('time').getAttribute('datetime'),
        href: row.querySelector('a').getAttribute('href'),
        values: [...row.querySelectorAll('td')].map(cell => cell.textContent),
      }));
      expect(screen.getByRole('heading', { name: model.heading })).toBeInTheDocument();
      expect(screen.getByRole('table', { name: model.caption })).toBeInTheDocument();
      expect(container.textContent).toContain(model.limitations);
      expect(projectRows(container)).toEqual(projectRows(initial));
      expect(projectRows(container)).toHaveLength(7);
      expect(screen.getByRole('link', { name: model.archiveLabel })).toHaveAttribute('href', model.archiveHref);
    });
  }
});
