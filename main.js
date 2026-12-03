import { World } from './src/World/World';
import { initTour } from './src/ui/tour.js';

async function main() {
  const container = document.querySelector('#scene-container');
  const world = new World(container);

  try {
    await world.init();
  } catch (error) {
    console.error('Não foi possível carregar todos os elementos da cena:', error);
    document.body.classList.add('has-load-error');
    const message = document.querySelector('#loading-screen p');
    if (message) {
      message.textContent = 'A cena abriu, mas alguns modelos não puderam ser carregados. Verifique a conexão e recarregue.';
    }
  } finally {
    world.start();
    requestAnimationFrame(() => {
      document.body.classList.add('is-ready');
      initTour();
    });
  }
}

main().catch((error) => {
  console.error(error);
  document.body.classList.add('has-load-error');
  const message = document.querySelector('#loading-screen p');
  if (message) {
    message.textContent = 'Não foi possível iniciar o visualizador. Abra o console para mais detalhes.';
  }
});
