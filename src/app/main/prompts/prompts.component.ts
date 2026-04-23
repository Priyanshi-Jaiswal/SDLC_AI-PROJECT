import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';
import { AppService } from '../../app.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-prompts',
  templateUrl: './prompts.component.html',
  styleUrls: ['./prompts.component.scss']
})

export class PromptsComponent implements AfterViewInit {
  chatHistory: { question: string, answer: string, isLoading: boolean, upvoted: boolean, downvoted: boolean, image_urls?: string[], sources?: {display_text: string; download_filename: string;}[], table_data?: any[]; }[] = [];
  searchKeyword: string = '';
  output: any;
  answer: any;
  isDisable = true;
  selectedProject: any;
  projects: any;
  feedback: any;
  like = "";

  public Object = Object;

  constructor(private appService: AppService) {
    // const storedHistory = sessionStorage.getItem('chatHistory');
    // if (storedHistory) {
    //   this.chatHistory = JSON.parse(storedHistory);
    // }
    if (sessionStorage.getItem('isFirstTimeLoad') == 'true') {
      window.location.reload();
      sessionStorage.setItem('isFirstTimeLoad', 'false');
    }
  }

  @ViewChild('chatContainer', { static: true }) chatContainer!: ElementRef;

  ngAfterViewInit() {
    this.scrollToBottom();
    this.getProjectData();
  }

  getProjectData() {
    this.appService.getProjectData().subscribe((result: any) => {
      this.projects = result["response"];
    });
  } 

  submit() {
    this.isDisable = true;
    this.feedback = "";
    if (!this.searchKeyword.trim()) {
      return;
    }
    this.chatHistory.push({ question: this.searchKeyword, answer: '', isLoading: true, upvoted: false, downvoted: false, image_urls: [], sources: [], table_data: [] });
    this.scrollToBottom();
    this.appService.askMe({ "question": this.searchKeyword, "project_name": this.selectedProject }).subscribe(res => {
      this.output = res;
      this.answer = this.output.answer;

      // const received_urls: string[] = this.output.image_urls || [];
      const image_urls = this.output.image_urls || [];
      const sources = this.output.sources || [];
      const table_data = this.output.table_data || [];

      this.chatHistory[this.chatHistory.length - 1].answer = this.answer;
      this.chatHistory[this.chatHistory.length - 1].table_data = table_data;
      this.chatHistory[this.chatHistory.length - 1].image_urls = image_urls;
      // this.chatHistory[this.chatHistory.length - 1].sources = sources;
      this.chatHistory[this.chatHistory.length - 1].sources =this.processSources(sources || []);
      this.chatHistory[this.chatHistory.length - 1].isLoading = false;
      sessionStorage.setItem('chatHistory', JSON.stringify(this.chatHistory));
      this.isDisable = false;
      this.scrollToBottom();
    });
    this.searchKeyword = '';
    this.scrollToBottom();
  }

  processSources(sources: string[]): { display_text: string; download_filename: string; }[] {
    if (!sources || sources.length === 0) return [];
    
    const processedSources: { display_text: string; download_filename: string; }[] = [];
  
    for (const source of sources) {
        let displayFilename = 'Source File';
        let downloadFilename = 'Source File';
  
        // 1. Extract Filename for Display (Text between "Source: " and the first comma)
        const displayMatch = source.match(/Source: filename = ([^,]+)/);
        if (displayMatch && displayMatch[1]) {
            displayFilename = displayMatch[1].trim();
        }
  
        // 2. Extract Filename for Download (from the 'filepath=' part)
        const filepathMatch = source.match(/filepath\s*=\s*(.*)/);
        if (filepathMatch && filepathMatch[1]) {
            const fullPath = filepathMatch[1].trim();
            // Get the last segment after a slash (the filename)
            const parts = fullPath.split(/[\/\\]/); 
            downloadFilename = parts[parts.length - 1].trim(); 
        } else {
            // Fallback
             downloadFilename = displayFilename;
        }
  
        // Clean up display text
        const displayText = `${displayFilename}`;
        
        console.log("Parsed Download Filename:", downloadFilename);
  
        processedSources.push({
            display_text: displayText,
            download_filename: downloadFilename
        });
    }
    return processedSources;
  }

  downloadSourceFile(fileName: string): void {
    console.log("--- Attempting File Download ---");
      console.log("Project:", this.selectedProject);
      console.log("File Name:", fileName);
  
      // const projectName = this.currentProject || this.selectedProject;
  
    if (!this.selectedProject || !fileName) {
        console.error("Missing project name or file name for download.");
        return;
    }
  
    // Call the service method defined in app.service.ts
    this.appService.downloadFile(this.selectedProject, fileName).subscribe(
        (response: Blob) => {
            // 1. Create a temporary URL for the Blob object
            const downloadUrl = window.URL.createObjectURL(response);
            
            // 2. Create a temporary anchor element
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = fileName; // Use the actual filename
            
            // 3. Programmatically click the link to trigger download
            document.body.appendChild(link);
            link.click();
            
            // 4. Clean up the temporary URL and element
            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);
        },
        (error: HttpErrorResponse) => {
            console.error('File download failed:', error);
            alert(`Error downloading file: ${fileName}. Please check the logs.`);
        }
    );
  }

  onProjectChange(event: any) {
    this.isDisable = false;
    this.selectedProject = event.value;
  }

  formatAnswer(text: string): string {
    if (!text) return '';
  
    return text
      // 1. Handle Bold: **text** -> <b>text</b>
      .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
      
      // 2. Handle Inline Code: `text` -> <code class="inline-code">$1</code>
      .replace(/`(.*?)`/g, '<code class="inline-code">$1</code>')
      
      // 3. Handle Bullet Points and Line Breaks
      .split('\n').map(line => {
        if (line.trim().startsWith('*')) {
          return `• ${line.trim().substring(1).trim()}<br/>`;
        }
        return line + '<br/>';
      }).join('');
  }

  scrollToBottom() {
    try {
      this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
    } catch (err) { }
  }

  onFeedback(chat: any) {
    const obj = {
      "question": chat.question,
      "answer": chat.answer,
      "project": this.selectedProject,
      "feedback": this.feedback,
    }
    this.appService.feedback(obj).subscribe(res => { });
  }

  onUp(chat: any) {
    if (chat.upvoted) {
      chat.upvoted = false;
      this.feedback = "neutral";
    } else {
      chat.upvoted = true;
      chat.downvoted = false;
      this.feedback = "like";
    }
    this.onFeedback(chat);
  }

  onDown(chat: any) {
    if (chat.downvoted) {
      chat.downvoted = false;
      this.feedback = "neutral";
    } else {
      chat.downvoted = true;
      chat.upvoted = false;
      this.feedback = "disLike";
    }
    this.onFeedback(chat);
  }
}