import { pipeline, TokenClassificationPipeline, env } from '@huggingface/transformers';

// Allow remote models and disable local models to avoid unnecessary fetch attempts
env.allowLocalModels = false;
env.allowRemoteModels = true;

export function maskPII(text: string, entities: any[]) {
  // Sort entities by start index in descending order to avoid offset issues while replacing
  const sortedEntities = [...entities].sort((a, b) => b.start - a.start);
  
  let maskedText = text;
  for (const entity of sortedEntities) {
    const start = entity.start;
    const end = entity.end;
    const label = entity.entity;
    
    maskedText = maskedText.substring(0, start) + `[${label}]` + maskedText.substring(end);
  }
  
  return maskedText;
}

// Only run this if we are in a browser environment
if (typeof document !== 'undefined') {
  const inputElement = document.getElementById('input') as HTMLTextAreaElement;
  const filterBtn = document.getElementById('filter-btn') as HTMLButtonElement;
  const statusElement = document.getElementById('status') as HTMLSpanElement;
  const resultContainer = document.getElementById('result-container') as HTMLDivElement;
  const resultElement = document.getElementById('result') as HTMLDivElement;

  let pipe: TokenClassificationPipeline | null = null;

  const initPipeline = async () => {
    try {
      statusElement.textContent = 'Initializing...';
      filterBtn.disabled = true;

      // Using fp32 as it is the only version guaranteed to work on WASM/CPU 
      // without specialized operators. Note: ~3GB download required on first run.
      pipe = (await pipeline('token-classification', 'openai/privacy-filter', {
        dtype: 'fp32',
        quantized: false,
        progress_callback: (progress: any) => {
          if (progress.status === 'progress') {
            statusElement.textContent = `Downloading model: ${progress.progress.toFixed(1)}% (${progress.file})`;
          } else if (progress.status === 'initiate') {
            statusElement.textContent = `Initiating: ${progress.file}`;
          } else if (progress.status === 'done') {
            statusElement.textContent = `Downloaded: ${progress.file}`;
          }
        }
      })) as TokenClassificationPipeline;

      statusElement.textContent = 'Model loaded and ready!';
      filterBtn.disabled = false;
    } catch (error: any) {
      console.error('Failed to load model:', error);
      statusElement.textContent = `Error: ${error.message || 'Check console'}`;
      // Let the user try again if it fails
      filterBtn.disabled = false;
      filterBtn.textContent = 'Retry Loading Model';
    }
  };

  filterBtn.addEventListener('click', async () => {
    const text = inputElement.value.trim();
    if (!text) return;

    if (!pipe) {
      statusElement.textContent = 'Pipeline not initialized.';
      return;
    }

    try {
      statusElement.textContent = 'Filtering PII...';
      filterBtn.disabled = true;

      const output = await pipe(text);
      console.log('Model output:', output);

      const maskedText = maskPII(text, output as any[]);
      
      resultElement.textContent = maskedText;
      resultContainer.classList.remove('hidden');
      statusElement.textContent = 'Done!';
    } catch (error) {
      console.error('Filtering failed:', error);
      statusElement.textContent = 'Error during filtering.';
    } finally {
      filterBtn.disabled = false;
    }
  });

  // Initialize on load
  initPipeline();
}
