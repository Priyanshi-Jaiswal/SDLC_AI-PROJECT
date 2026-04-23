import { AfterViewInit, Component, ElementRef, ViewChild, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { AppService, GenerateIacFileResponse, GeneratedContent } from '../../app.service';
// import { FileSelectionService, DocumentNode } from '../../shared/file-selection.service';
import { FileSelectionService, DocumentNode } from '../../shared/file-selection.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';

interface ChatMessage {
  question: string;
  answerParts: GeneratedContent[];
  isLoading: boolean;
  isError?: boolean;
}

@Component({
  selector: 'app-chat-interface',
  templateUrl: './chat-interface.component.html',
  styleUrl: './chat-interface.component.scss'
})
export class ChatInterfaceComponent implements OnInit, AfterViewInit, OnDestroy {
  chatHistory: ChatMessage[] = [];
  searchKeyword: string = '';
  isDisable = true;
  selectedProject: any;
  projects: any;
  feedback: any;
  like = "";

  private selectedFileSubscription!: Subscription;
  currentSelectedFile: DocumentNode | null = null;

  @ViewChild('chatContainer', { static: true }) chatContainer!: ElementRef;

  constructor(
    private appService: AppService,
    private fileSelectionService: FileSelectionService,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.selectedFileSubscription = this.fileSelectionService.selectedFile$.subscribe(file => {
      this.currentSelectedFile = file;
      if (file && file.type === 'file') {
        console.log('ChatInterface: Currently selected file for context:', file.name, 'Path:', file.fullPathInProject, 'Project:', file.projectRootName);
      } else if (file && file.type === 'folder') {
        console.log('ChatInterface: A folder was selected. No file content provided for LLM context.');
      } else {
        console.log('ChatInterface: No file currently selected for AI context.');
      }
      this.cdr.detectChanges();
      this.scrollToBottom();
    });

    this.getProjectData();
  }

  ngAfterViewInit() {
    this.scrollToBottom();
  }

  ngOnDestroy(): void {
    if (this.selectedFileSubscription) {
      this.selectedFileSubscription.unsubscribe();
    }
  }

  getProjectData() {
    this.appService.getGitProjectData().subscribe((result: any) => {
      this.projects = result["response"];
      if (!this.selectedProject && this.projects && this.projects.length > 0) {
        this.selectedProject = this.projects[0]?.name || null;
      }
    });
  }

  submit() {
    const prompt = this.searchKeyword.trim();
    if (!prompt) {
      return;
    }

    this.isDisable = true;
    this.feedback = "";

    this.chatHistory.push({
      question: prompt,
      answerParts: [],
      isLoading: true,
      isError: false
    });
    this.searchKeyword = '';
    this.saveChatHistory();
    this.scrollToBottom();

    let projectRootName: string | null = null;
    let fileContent: string | null = null;
    let fileName: string | null = null;
    let filePathInProject: string | null = null;

    if (this.currentSelectedFile && this.currentSelectedFile.type === 'file') {
      projectRootName = this.currentSelectedFile.projectRootName || null;
      fileContent = this.currentSelectedFile.content || null;
      fileName = this.currentSelectedFile.name || null;
      filePathInProject = this.currentSelectedFile.fullPathInProject || null;

      if (!projectRootName) {
        console.warn('Selected file does not have an associated project name. AI query might be less effective.');
      }
    } else {
      console.warn('No file selected, or selected item is a folder. Sending LLM prompt without specific file content context.');
    }

    const effectiveProjectName = projectRootName || this.selectedProject || 'DefaultProject';

    this.appService.generateIacFile(
      prompt,
      effectiveProjectName,
      fileContent,
      fileName,
      filePathInProject
    ).subscribe({
      next: (response: GenerateIacFileResponse) => {
        const lastChatIndex = this.chatHistory.length - 1;

        this.chatHistory[lastChatIndex].answerParts = [];

        this.chatHistory[lastChatIndex].answerParts.push({
          content: response.explanation.content,
          type: response.explanation.type
        });

        const formattedCodeContent = response.generated_code.content.replace(/\\n/g, '\n');
        this.chatHistory[lastChatIndex].answerParts.push({
          content: formattedCodeContent,
          type: response.generated_code.type,
          language: response.generated_code.language
        });

        this.chatHistory[lastChatIndex].answerParts.push({
          content: `Suggested Path: \`${response.suggested_file_path.content}\``,
          type: response.suggested_file_path.type
        });

        this.chatHistory[lastChatIndex].isLoading = false;
        this.chatHistory[lastChatIndex].isError = false;

        this.isDisable = false;
        this.saveChatHistory();
        this.cdr.detectChanges();
        this.scrollToBottom();
      },
      error: (error) => {
        console.error('Error from LLM API:', error);
        this.handleError(error.error?.message || error.message || 'An unknown error occurred while contacting AI.', this.chatHistory.length - 1);
        this.isDisable = false;
      }
    });
  }

  openCodeInEditor(codePart: GeneratedContent): void {
    if (codePart.type === 'code' && codePart.content) {

      const lastChatEntry = this.chatHistory[this.chatHistory.length - 1];
      const suggestedPathPart = lastChatEntry.answerParts.find(p => p.content.startsWith('Suggested Path:'));

      let fileName: string = 'generated_code.txt';
      let language: string = codePart.language || 'plaintext';
      let suggestedFullPath: string | undefined;

      if (suggestedPathPart && suggestedPathPart.content) {
        const pathMatch = suggestedPathPart.content.match(/`([^`]+)`/);
        if (pathMatch && pathMatch[1]) {
          const fullPath = pathMatch[1];
          suggestedFullPath = fullPath;
          fileName = fullPath.substring(fullPath.lastIndexOf('/') + 1);

          language = this.getLanguageFromFileName(fileName) || language;
        }
      } else {
        const ext = this.getExtensionFromLanguage(language);
        if (ext) {
          fileName = `generated_code.${ext}`;
        }
      }

      this.fileSelectionService.openGeneratedCodeInEditor(fileName, codePart.content, language, suggestedFullPath, true);
      console.log(`Opening generated code in editor: Name=${fileName}, Language=${language}, Path=${suggestedFullPath || 'N/A'}`);
    }
  }

  async copyCodeToClipboard(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.snackBar.open('Code copied to clipboard!', 'Dismiss', {
        duration: 2000,
        horizontalPosition: 'end',
        verticalPosition: 'bottom',
      });
      console.log('Code copied to clipboard successfully.');
    } catch (err) {
      console.error('Failed to copy code to clipboard:', err);
      this.snackBar.open('Failed to copy code.', 'Dismiss', {
        duration: 3000,
        horizontalPosition: 'end',
        verticalPosition: 'bottom',
        panelClass: ['snackbar-error']
      });
    }
  }


  private getLanguageFromFileName(fileName: string): string {
    const extension = fileName.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'js': case 'mjs': case 'cjs': return 'javascript';
      case 'ts': return 'typescript';
      case 'html': case 'htm': return 'html';
      case 'css': return 'css';
      case 'json': return 'json';
      case 'xml': return 'xml';
      case 'py': return 'python';
      case 'java': return 'java';
      case 'c': return 'c';
      case 'cpp': return 'cpp';
      case 'cs': return 'csharp';
      case 'go': return 'go';
      case 'php': return 'php';
      case 'rb': return 'ruby';
      case 'md': return 'markdown';
      case 'scss': return 'scss';
      case 'less': return 'less';
      case 'yaml': case 'yml': return 'yaml';
      case 'sql': return 'sql';
      case 'sh': return 'shell';
      case 'jsonc': return 'jsonc';
      default: return 'plaintext';
    }
  }

  private getExtensionFromLanguage(language: string): string | null {
    switch (language) {
      case 'javascript': return 'js';
      case 'typescript': return 'ts';
      case 'html': return 'html';
      case 'css': return 'css';
      case 'json': return 'json';
      case 'python': return 'py';
      case 'java': return 'java';
      case 'csharp': return 'cs';
      case 'go': return 'go';
      case 'php': return 'php';
      case 'ruby': return 'rb';
      case 'markdown': return 'md';
      case 'yaml': return 'yaml';
      case 'shell': return 'sh';
      default: return null;
    }
  }

  private handleError(errorMessage: string, index: number): void {
    if (index >= 0 && index < this.chatHistory.length) {
      this.chatHistory[index].answerParts = [{ content: `Error: ${errorMessage}`, type: 'text' }];
      this.chatHistory[index].isLoading = false;
      this.chatHistory[index].isError = true;
      this.saveChatHistory();
      this.cdr.detectChanges();
      this.scrollToBottom();
    }
  }

  private saveChatHistory(): void {
    sessionStorage.setItem('chatHistory', JSON.stringify(this.chatHistory));
  }

  onProjectChange(event: any) {
    this.isDisable = false;
    this.selectedProject = event.value;
  }

  scrollToBottom() {
    try {
      setTimeout(() => {
        this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
      }, 0);
    } catch (err) {
      console.error("Scroll to bottom failed:", err);
    }
  }

  feedbackSubmit(value: string) {
    this.feedback = value;
    const lastQuestion = this.chatHistory[this.chatHistory.length - 1].question;
    const combinedAnswer = this.chatHistory[this.chatHistory.length - 1].answerParts
      .map(part => part.content)
      .join('\n\n');

    this.appService.feedback({ "query": lastQuestion, "answer": combinedAnswer, "feedback": value }).subscribe(res => {
      this.like = "Thank you for the feedback";
      setTimeout(() => {
        this.like = "";
      }, 3000);
    });
  }
}