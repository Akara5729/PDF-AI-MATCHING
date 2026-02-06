<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "../lib/Icon.svelte";

  export let article: string;
  export let scenarioId: string = "";

  const dispatch = createEventDispatcher();

  function handleNext() {
    dispatch("next");
  }

  // A) Download scenario as JSON
  async function downloadScenario() {
    if (!scenarioId) return;

    try {
      // Use the API URL from environment variable for proper backend request
      const apiUrl = import.meta.env.VITE_API_URL || "";
      const response = await fetch(
        `${apiUrl}/api/scenario/${scenarioId}/export`,
      );
      const blob = await response.blob();

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `scenario-${scenarioId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to download scenario:", error);
    }
  }
</script>

<div class="max-w-3xl mx-auto">
  <h2 class="text-3xl font-bold text-gray-900 mb-6 flex items-center">
    <Icon name="document" className="w-8 h-8 mr-3 text-indigo-600" />
    Read the Scenario Carefully
  </h2>

  <div
    class="bg-gradient-to-r from-yellow-50 to-amber-50 border-l-4 border-yellow-400 p-6 rounded-lg mb-8"
  >
    <div class="flex items-start">
      <Icon
        name="sparkles"
        className="w-6 h-6 text-yellow-600 mr-3 flex-shrink-0 mt-1"
      />
      <div>
        <h3 class="font-semibold text-yellow-900 mb-2">
          Important Instructions
        </h3>
        <p class="text-yellow-800 text-sm">
          Read this scenario carefully. It contains all the information you need
          to fill out the form in the next step. Pay attention to names, dates,
          addresses, and numbers.
        </p>
      </div>
    </div>
  </div>

  <div class="bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
    <div class="prose prose-lg max-w-none">
      {#each article.split("\n") as paragraph}
        {#if paragraph.trim()}
          <p class="text-gray-700 leading-relaxed mb-4">{paragraph}</p>
        {/if}
      {/each}
    </div>
  </div>

  <div class="mt-8 flex justify-between items-center">
    <div class="flex items-center space-x-4">
      <p class="text-sm text-gray-500">
        <Icon name="check" className="w-4 h-4 inline mr-1" />
        Take your time to read and understand the scenario
      </p>

      {#if scenarioId}
        <button
          type="button"
          on:click={downloadScenario}
          class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors flex items-center"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
            class="w-4 h-4 mr-2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
            />
          </svg>
          Export (JSON)
        </button>
      {/if}
    </div>

    <button
      type="button"
      on:click={handleNext}
      class="px-8 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors flex items-center"
    >
      Continue to Form
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        class="w-5 h-5 ml-2"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
        />
      </svg>
    </button>
  </div>
</div>
