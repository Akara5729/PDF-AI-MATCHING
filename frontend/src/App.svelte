<script lang="ts">
  import Upload from "./components/Upload.svelte";
  import Article from "./components/Article.svelte";
  import FormFill from "./components/FormFill.svelte";
  import Results from "./components/Results.svelte";
  import Icon from "./lib/Icon.svelte";

  type Step = "upload" | "article" | "form" | "results";

  let currentStep: Step = "upload";
  let scenarioId: string = "";
  let article: string = "";
  let fields: Array<{ name: string; value: string }> = [];
  let pdfUrl: string = "";
  let results: any = null;

  function handleUploadSuccess(event: CustomEvent) {
    const {
      scenarioId: id,
      article: art,
      fields: flds,
      pdfUrl: url,
    } = event.detail;
    scenarioId = id;
    article = art;
    fields = flds;
    pdfUrl = url;
    currentStep = "article";
  }

  function handleArticleRead() {
    currentStep = "form";
  }

  function handleFormSubmit(event: CustomEvent) {
    results = event.detail;
    currentStep = "results";
  }

  function handleRestart() {
    currentStep = "upload";
    scenarioId = "";
    article = "";
    fields = [];
    pdfUrl = "";
    results = null;
  }
</script>

<main
  class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4"
>
  <div class="max-w-5xl mx-auto">
    <!-- Header -->
    <div class="text-center mb-12">
      <div class="flex items-center justify-center mb-4">
        <Icon name="sparkles" className="w-12 h-12 text-indigo-600 mr-3" />
        <h1 class="text-4xl font-bold text-gray-900">PDF Matching AI</h1>
      </div>
      <p class="text-gray-600 text-lg">
        Upload PDF, Generate Scenario, Fill Form & Get Score
      </p>
    </div>

    <!-- Progress Steps -->
    <div class="mb-12">
      <div class="flex items-center justify-center space-x-4">
        {#each [{ key: "upload", label: "Upload", icon: "upload" }, { key: "article", label: "Read Scenario", icon: "document" }, { key: "form", label: "Fill Form", icon: "pencil" }, { key: "results", label: "Results", icon: "chartBar" }] as step, index}
          <div class="flex items-center">
            <div
              class="flex items-center justify-center w-12 h-12 rounded-full {currentStep ===
              step.key
                ? 'bg-indigo-600 text-white'
                : index <
                    ['upload', 'article', 'form', 'results'].indexOf(
                      currentStep,
                    )
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-300 text-gray-600'}"
            >
              <Icon name={step.icon} className="w-6 h-6" />
            </div>
            {#if index < 3}
              <div
                class="w-16 h-1 {index <
                ['upload', 'article', 'form', 'results'].indexOf(currentStep)
                  ? 'bg-green-500'
                  : 'bg-gray-300'}"
              />
            {/if}
          </div>
        {/each}
      </div>
      <div class="flex items-center justify-center space-x-4 mt-2">
        {#each ["Upload", "Read Scenario", "Fill Form", "Results"] as label}
          <div class="w-32 text-center text-sm text-gray-600">{label}</div>
        {/each}
      </div>
    </div>

    <!-- Content -->
    <div class="bg-white rounded-2xl shadow-xl p-8">
      {#if currentStep === "upload"}
        <Upload on:success={handleUploadSuccess} />
      {:else if currentStep === "article"}
        <Article {article} {scenarioId} on:next={handleArticleRead} />
      {:else if currentStep === "form"}
        <FormFill {scenarioId} {fields} {pdfUrl} on:submit={handleFormSubmit} />
      {:else if currentStep === "results"}
        <Results {results} on:restart={handleRestart} />
      {/if}
    </div>

    <!-- Footer -->
    <div class="text-center mt-8 text-gray-500 text-sm">
      <p>
        Powered by Cloudflare Workers AI • Built with Bun, Elysia.js & Svelte
      </p>
    </div>
  </div>
</main>
