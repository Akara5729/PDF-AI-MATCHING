<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Icon from '../lib/Icon.svelte';

  const dispatch = createEventDispatcher();

  let pdfFile: File | null = null;
  let loading = false;
  let error = '';
  let dragActive = false;

  function handleFileInput(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
      pdfFile = target.files[0];
      error = '';
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragActive = false;

    if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
      const file = event.dataTransfer.files[0];
      if (file.type === 'application/pdf') {
        pdfFile = file;
        error = '';
      } else {
        error = 'Please upload a PDF file';
      }
    }
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    dragActive = true;
  }

  function handleDragLeave() {
    dragActive = false;
  }

  async function handleSubmit() {
    if (!pdfFile) {
      error = 'Please select a PDF file';
      return;
    }

    loading = true;
    error = '';

    try {
      const formData = new FormData();
      formData.append('pdf', pdfFile);

      // Smart API URL detection
      const apiUrl = import.meta.env.VITE_API_URL ||
        (typeof window !== 'undefined' && window.location.hostname === 'localhost'
          ? 'http://localhost:3737'
          : 'https://docu-be.platka.io');

      const response = await fetch(`${apiUrl}/api/upload`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.error) {
        error = data.error;
      } else {
        dispatch('success', data);
      }
    } catch (err: any) {
      error = err.message || 'Failed to upload PDF';
    } finally {
      loading = false;
    }
  }
</script>

<div class="max-w-2xl mx-auto">
  <h2 class="text-3xl font-bold text-gray-900 mb-6 flex items-center">
    <Icon name="upload" className="w-8 h-8 mr-3 text-indigo-600" />
    Upload PDF Form
  </h2>

  <p class="text-gray-600 mb-8">
    Upload any PDF form. The AI will extract the fields and generate a realistic scenario story
    containing the information.
  </p>

  <div class="bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-500 p-4 rounded-lg mb-8">
    <div class="flex items-start">
      <Icon name="sparkles" className="w-5 h-5 text-blue-600 mr-3 flex-shrink-0 mt-0.5" />
      <div>
        <h3 class="font-semibold text-blue-900 mb-1">Cloudflare AI Configured</h3>
        <p class="text-sm text-blue-800">
          AI scenario generation is ready. Cloudflare credentials are configured in the server environment.
        </p>
      </div>
    </div>
  </div>

  <!-- File Upload Area -->
  <div
    class="border-2 border-dashed rounded-xl p-12 text-center transition-colors {dragActive
      ? 'border-indigo-500 bg-indigo-50'
      : 'border-gray-300 bg-gray-50'}"
    on:drop={handleDrop}
    on:dragover={handleDragOver}
    on:dragleave={handleDragLeave}
  >
    {#if pdfFile}
      <div class="flex items-center justify-center mb-4">
        <Icon name="document" className="w-16 h-16 text-green-500" />
      </div>
      <p class="text-lg font-semibold text-gray-900">{pdfFile.name}</p>
      <p class="text-sm text-gray-500 mt-2">
        {(pdfFile.size / 1024).toFixed(2)} KB
      </p>
      <button
        type="button"
        on:click={() => (pdfFile = null)}
        class="mt-4 text-sm text-red-600 hover:text-red-800"
      >
        Remove file
      </button>
    {:else}
      <div class="flex items-center justify-center mb-4">
        <Icon name="upload" className="w-16 h-16 text-gray-400" />
      </div>
      <p class="text-lg font-semibold text-gray-700 mb-2">
        Drop your PDF here or click to browse
      </p>
      <p class="text-sm text-gray-500 mb-4">PDF files only, max 10MB</p>
      <label class="cursor-pointer">
        <span
          class="inline-block px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Select PDF File
        </span>
        <input
          type="file"
          accept="application/pdf"
          on:change={handleFileInput}
          class="hidden"
        />
      </label>
    {/if}
  </div>

  {#if error}
    <div class="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
      <Icon name="xmark" className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
      <p class="text-red-800">{error}</p>
    </div>
  {/if}

  <button
    type="button"
    on:click={handleSubmit}
    disabled={loading || !pdfFile}
    class="mt-8 w-full py-4 px-6 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
  >
    {#if loading}
      <Icon name="arrowPath" className="w-5 h-5 mr-2 animate-spin" />
      Processing PDF...
    {:else}
      <Icon name="sparkles" className="w-5 h-5 mr-2" />
      Generate AI Scenario
    {/if}
  </button>
</div>
