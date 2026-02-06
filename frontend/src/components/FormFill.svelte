<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "../lib/Icon.svelte";

  export let scenarioId: string;
  export let fields: Array<{ name: string; value: string }>;
  export let pdfUrl: string;

  const dispatch = createEventDispatcher();

  let filledPdf: File | null = null;
  let loading = false;
  let error = "";
  let dragActive = false;

  function handleFileInput(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
      filledPdf = target.files[0];
      error = "";
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragActive = false;

    if (event.dataTransfer?.files && event.dataTransfer.files[0]) {
      const file = event.dataTransfer.files[0];
      if (file.type === "application/pdf") {
        filledPdf = file;
        error = "";
      } else {
        error = "Please upload a PDF file";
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
    if (!filledPdf) {
      error = "Please upload the filled PDF file";
      return;
    }

    loading = true;
    error = "";

    try {
      const formData = new FormData();
      formData.append("pdf", filledPdf);

      // Smart API URL detection
      const apiUrl =
        import.meta.env.VITE_API_URL ||
        (typeof window !== "undefined" &&
        window.location.hostname === "localhost"
          ? "http://localhost:3737"
          : "https://docu-be.platka.io");

      const response = await fetch(`${apiUrl}/api/submit/${scenarioId}`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (data.error) {
        error = data.error;
      } else {
        dispatch("submit", data);
      }
    } catch (err: any) {
      error = err.message || "Failed to submit PDF";
    } finally {
      loading = false;
    }
  }
</script>

<div class="max-w-4xl mx-auto">
  <h2 class="text-3xl font-bold text-gray-900 mb-6 flex items-center">
    <Icon name="pencil" className="w-8 h-8 mr-3 text-indigo-600" />
    Fill the Form
  </h2>

  <div
    class="bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-400 p-6 rounded-lg mb-8"
  >
    <div class="flex items-start">
      <Icon
        name="document"
        className="w-6 h-6 text-blue-600 mr-3 flex-shrink-0 mt-1"
      />
      <div>
        <h3 class="font-semibold text-blue-900 mb-2">Instructions</h3>
        <ol
          class="text-blue-800 text-sm mb-2 list-decimal list-inside space-y-1"
        >
          <li>Download the original PDF form below</li>
          <li>Fill it based on the scenario you just read</li>
          <li>Save or print the filled PDF</li>
          <li>Upload the filled PDF here for scoring</li>
        </ol>
        <a
          href={pdfUrl}
          download
          class="inline-flex items-center text-sm bg-blue-700 text-white px-4 py-2 rounded-lg hover:bg-blue-900 mt-2"
        >
          <Icon name="document" className="w-4 h-4 mr-1" />
          Download Original PDF Form
        </a>
      </div>
    </div>
  </div>

  <!-- Upload Filled PDF -->
  <div class="mb-8">
    <label class="block text-lg font-semibold text-gray-900 mb-4"
      >Upload Your Filled PDF</label
    >
    <div
      class="border-2 border-dashed rounded-xl p-12 text-center transition-colors {dragActive
        ? 'border-indigo-500 bg-indigo-50'
        : 'border-gray-300 bg-gray-50'}"
      on:drop={handleDrop}
      on:dragover={handleDragOver}
      on:dragleave={handleDragLeave}
    >
      {#if filledPdf}
        <div class="flex items-center justify-center mb-4">
          <Icon name="document" className="w-16 h-16 text-green-500" />
        </div>
        <p class="text-lg font-semibold text-gray-900">{filledPdf.name}</p>
        <p class="text-sm text-gray-500 mt-2">
          {(filledPdf.size / 1024).toFixed(2)} KB
        </p>
        <button
          type="button"
          on:click={() => (filledPdf = null)}
          class="mt-4 text-sm text-red-600 hover:text-red-800"
        >
          Remove file
        </button>
      {:else}
        <div class="flex items-center justify-center mb-4">
          <Icon name="upload" className="w-16 h-16 text-gray-400" />
        </div>
        <p class="text-lg font-semibold text-gray-700 mb-2">
          Drop your filled PDF here or click to browse
        </p>
        <p class="text-sm text-gray-500 mb-4">PDF files only</p>
        <label class="cursor-pointer">
          <span
            class="inline-block px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Select Filled PDF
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
  </div>

  <form on:submit|preventDefault={handleSubmit} class="space-y-6">
    {#if error}
      <div
        class="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start"
      >
        <Icon
          name="xmark"
          className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5"
        />
        <p class="text-red-800">{error}</p>
      </div>
    {/if}

    <div class="pt-4">
      <button
        type="submit"
        disabled={loading}
        class="w-full py-4 px-6 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
      >
        {#if loading}
          <Icon name="arrowPath" className="w-5 h-5 mr-2 animate-spin" />
          Analyzing PDF...
        {:else}
          <Icon name="check" className="w-5 h-5 mr-2" />
          Submit for Scoring
        {/if}
      </button>
    </div>
  </form>
</div>
