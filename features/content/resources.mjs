import { DomainError, text } from '../../lib/domain.mjs';

async function requestJson(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store' });
    if (!response.ok) throw new Error('Fonte indisponível');
    return await response.json();
  } catch {
    throw new DomainError('Não foi possível consultar esta fonte. Tente novamente.', 502);
  }
}

function httpsUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:') url.protocol = 'https:';
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function resource({ id, title, description = '', url, image = '', attribution = '', licenseUrl = '' }) {
  return {
    id: String(id).slice(0, 100),
    title: String(title || 'Material de apoio').slice(0, 180),
    description: String(description).replace(/<[^>]*>/g, '').slice(0, 700),
    url: httpsUrl(url),
    image: httpsUrl(image),
    attribution: String(attribution).slice(0, 300),
    licenseUrl: httpsUrl(licenseUrl),
  };
}

export async function searchResources(source, query) {
  const term = encodeURIComponent(text(query, 120));
  let items;
  switch (source) {
    case 'open-library': {
      const data = await requestJson(`https://openlibrary.org/search.json?q=${term}&limit=6&fields=key,title,author_name,first_publish_year&lang=pt`);
      items = (data.docs || []).map((book) => resource({
        id: book.key, title: book.title,
        description: [book.author_name?.join(', '), book.first_publish_year].filter(Boolean).join(' · '),
        url: `https://openlibrary.org${book.key.startsWith('/') ? book.key : '/works/' + book.key}`,
        attribution: `Open Library · ${book.title}`,
      }));
      break;
    }
    case 'openverse': {
      const data = await requestJson(`https://api.openverse.org/v1/images/?q=${term}&page_size=6&mature=false`);
      items = (data.results || []).map((image) => resource({
        id: image.id, title: image.title,
        description: image.creator || '',
        url: image.foreign_landing_url, image: image.url,
        attribution: `${String(image.title || 'Imagem').slice(0, 140)} · ${String(image.creator || 'Autor não informado').slice(0, 80)} · ${String(image.license || '').toUpperCase()} ${image.license_version || ''}`,
        licenseUrl: image.license_url,
      }));
      break;
    }
    case 'ibge': {
      const data = await requestJson(`https://servicodados.ibge.gov.br/api/v3/noticias/?busca=${term}&qtd=6`);
      items = (data.items || []).map((article) => resource({
        id: article.id, title: article.titulo, description: article.introducao,
        url: article.link, attribution: `Agência IBGE Notícias · ${article.titulo}`,
      }));
      break;
    }
    case 'nasa': {
      const data = await requestJson(`https://images-api.nasa.gov/search?q=${term}&media_type=image&page_size=6`);
      items = (data.collection?.items || []).filter((item) => item.data?.[0]).map((item) => {
        const image = item.data[0];
        return resource({
          id: image.nasa_id, title: image.title, description: image.description,
          url: `https://images.nasa.gov/details/${encodeURIComponent(image.nasa_id)}`,
          image: item.links?.find((link) => link.render === 'image')?.href,
          attribution: `${image.secondary_creator || image.photographer || image.center || 'NASA'} · ${image.title}`,
        });
      });
      break;
    }
    default:
      throw new DomainError('Escolha uma fonte de materiais.');
  }
  return items.filter((item) => item.url);
}
