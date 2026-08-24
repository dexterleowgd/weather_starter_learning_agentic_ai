import { defineConfig } from 'astro/config';
import mermaid from 'astro-mermaid';
import starlight from '@astrojs/starlight';

export default defineConfig({
  integrations: [
    mermaid(),
    starlight({
      title: 'Weather Starter Docs',
      sidebar: [
        { label: 'Overview', link: '/' },
        { label: 'Getting started', link: '/getting-started/' },
        {
          label: 'Architecture',
          items: [
            { label: 'System architecture', link: '/architecture/' },
            { label: 'Data flow', link: '/architecture/data-flow/' },
          ],
        },
        {
          label: 'Backend',
          items: [
            { label: 'HTTP API', link: '/backend/api/' },
            { label: 'Weather client', link: '/backend/weather-client/' },
            { label: 'Database', link: '/backend/database/' },
          ],
        },
        {
          label: 'Frontend',
          items: [{ label: 'Frontend architecture', link: '/frontend/' }],
        },
        {
          label: 'Development',
          items: [{ label: 'Testing and workflows', link: '/development/testing/' }],
        },
      ],
    }),
  ],
});
