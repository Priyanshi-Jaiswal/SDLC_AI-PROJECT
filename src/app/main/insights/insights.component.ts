import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { AppService } from '../../app.service';
import { Observable } from 'rxjs';

interface FileWithLogs {
  name: string;
  logs: string;
}

interface DeviceFiles {
  [deviceName: string]: string[];
}

interface ChatMessage {
  type: 'question' | 'answer' | 'loading';
  text?: string;
}

@Component({
  selector: 'app-insights',
  templateUrl: './insights.component.html',
  styleUrl: './insights.component.scss'
})
export class InsightsComponent implements OnInit {
  devices: { name: string; files: string[] }[] = [];
  filteredDevices: { name: string; files: string[] }[] = [];
  allFiles: string[] = [];
  selectedFiles: string[] = [];
  selectedFilesWithLogs: FileWithLogs[] = [];

  selectedFileLogs = '';
  searchKeyword: string = '';
  isLoading = false;
  answer = '';
  promptQuery = '';
  selectedDevice: any = null;
  selectedFile: string = '';
  activeItem: any = null;
  displayedLogs: FileWithLogs[] = [];
  selectedTabIndex = 0;
  isDisable = true;
  selectedProject: any;
  projects: any;
  logSearchKeyword: string = '';
  fileSearchKeyword: string = '';
  filteredSelectedDeviceFiles: string[] = [];
  isSidenavHidden: boolean = false;

  chatHistory: ChatMessage[] = []; // Array to store chat history

  constructor(private appService: AppService, private cdr: ChangeDetectorRef) { }

  @ViewChild('chatContainer', { static: true }) chatContainer!: ElementRef;

  ngOnInit(): void {
    this.loadDevicesAndFiles();
    this.scrollToBottom();
    this.getProjectData();
  }

  toggleSidenav() {
    this.isSidenavHidden = !this.isSidenavHidden;
  }

  loadDevicesAndFiles() {
    this.appService.getTestDeviceLogs().subscribe(
      (data) => {
        console.log('Data received from backend:', data);
        this.devices = Object.keys(data).map(deviceName => ({
          name: deviceName,
          files: data[deviceName]
        }));
        this.filterDevices();
        this.updateAllFiles();
        if (this.selectedDevice) {
          this.filterSelectedDeviceFiles();
        }
      },
      (error) => {
        console.error('Error loading devices and files:', error);
      }
    );
  }

  updateAllFiles(): void {
    this.allFiles = this.devices.reduce((acc: string[], device) => {
      return [...acc, ...device.files];
    }, []);
  }

  selectDevice(device: any) {
    this.selectedDevice = device;
    this.activeItem = device;
    this.filterSelectedDeviceFiles();
  }

  toggleFileSelection(fileName: string, checked: boolean, deviceName: string) {
    const fileKey = `${deviceName}/${fileName}`;

    if (checked) {
      if (!this.selectedFiles.includes(fileKey)) {
        this.selectedFiles.push(fileKey);
        this.fetchLogContent(fileName, deviceName);

        const logAlreadyDisplayed = this.displayedLogs.some(log => log.name === fileKey);

        if (!logAlreadyDisplayed) {
          this.fetchLogContent(fileName, deviceName);
          this.selectedTabIndex = this.displayedLogs.length - 1;
        }
      }
    } else {
      const index = this.selectedFiles.indexOf(fileKey);
      if (index > -1) {
        this.selectedFiles.splice(index, 1);
      }

      const tabIndex = this.displayedLogs.findIndex(log => log.name === fileKey);
      if (tabIndex > -1) {
        this.closeTab(fileKey, tabIndex);
      }
    }
  }

  fetchLogContent(filename: string, deviceName?: string) {
    const user = this.appService.getUser();

    if (user && deviceName && filename) {
      this.appService.getLogContent(user, deviceName, filename).subscribe(
        (logContent) => {
          console.log(`Content of ${deviceName}/${filename}:`, logContent);
          const prefixedFilename = `${deviceName}/${filename}`;
          const existingLogIndex = this.displayedLogs.findIndex(log => log.name === prefixedFilename);
          if (existingLogIndex === -1) {
            this.displayedLogs.push({ name: prefixedFilename, logs: logContent });
            this.selectedTabIndex = this.displayedLogs.length - 1;
          } else {
            this.displayedLogs[existingLogIndex].logs = logContent;
            this.selectedTabIndex = existingLogIndex;
          }
        },
        (error) => {
          console.error(`Error loading logs for ${deviceName}/${filename}:`, error);
        }
      );
    }
  }

  removeLogsForFile(file: string) {
    const index = this.displayedLogs.findIndex(log => log.name === file);
    if (index > -1) {
      this.displayedLogs.splice(index, 1);
      const selectedFileIndex = this.selectedFiles.indexOf(file);
      if (selectedFileIndex > -1) {
        this.selectedFiles.splice(selectedFileIndex, 1);
      }
      if (this.selectedTabIndex >= this.displayedLogs.length) {
        this.selectedTabIndex = Math.max(0, this.displayedLogs.length - 1);
      }
    }
  }

  closeTab(fileName: string, index: number): void {
    this.displayedLogs.splice(index, 1);

    const fileIndex = this.selectedFiles.indexOf(fileName);
    if (fileIndex > -1) {
      this.selectedFiles.splice(fileIndex, 1);
    }

    if (this.selectedTabIndex >= this.displayedLogs.length) {
      this.selectedTabIndex = this.displayedLogs.length > 0 ? this.displayedLogs.length - 1 : 0;
    }
  }

  isSelectedFile(file: string): boolean {
    return this.selectedFiles.includes(file);
  }

  loadLogsForSelectedFiles() {
    this.selectedFiles.forEach(file => this.fetchLogContent(file));
  }

  analyze() {
    this.generateInsights('general');
  }

  rca() {
    this.generateInsights('rca');
  }

  generateInsights(insightType: string) {
    const user = this.appService.getUser();
    // this.chatHistory.push({ type: 'loading' });
    this.isLoading = true;
    this.cdr.detectChanges();
    this.isDisable = true;
    const currentQuestion = this.promptQuery; // Store the current question
    if (user && this.selectedFiles.length > 0 && this.selectedProject && currentQuestion) {
      this.chatHistory.push({ type: 'question', text: currentQuestion });
      this.chatHistory.push({ type: 'loading' }); // Add only loading initially
      this.cdr.detectChanges();

      this.appService.generateInsights(currentQuestion, this.selectedFiles, insightType, this.selectedProject)
        .subscribe(
          (response) => {
            this.isLoading = false;
            // Replace the 'loading' message with the question and answer
            const loadingIndex = this.chatHistory.findIndex(msg => msg.type === 'loading');
            if (loadingIndex !== -1) {
              this.chatHistory.splice(loadingIndex, 1);
            }
            this.chatHistory.push({ type: 'answer', text: response.response });
            this.cdr.detectChanges();
            console.log('chatHistory after response:', this.chatHistory);
            this.answer = response.response;
            this.promptQuery = '';
          },
          (error) => {
            this.isLoading = false;
            const loadingIndex = this.chatHistory.findIndex(msg => msg.type === 'loading');
            if (loadingIndex !== -1) {
              this.chatHistory.splice(loadingIndex, 1);
            }
            this.chatHistory.push({ type: 'answer', text: 'Error generating insights.' });
            this.cdr.detectChanges();
            console.error('chatHistory after error:', this.chatHistory);
            this.answer = 'Error generating insights.';
          }
        );
    } else {
      this.isLoading = false;
      this.cdr.detectChanges();
      this.answer = 'Please enter a prompt, select at least one file, and a project.';
      this.chatHistory.push({ type: 'answer', text: this.answer });
    }
  }

  submit() {
    // this.isLoading = true;
    this.isDisable = true;
    this.generateInsights('general');
  }

  getProjectData() {
    this.appService.getProjectData().subscribe((result: any) => {
      this.projects = result["response"];
    });
  }

  onProjectChange(event: any) {
    this.isDisable = false;
    this.selectedProject = event.value;
  }

  isActive(item: any): boolean {
    return this.activeItem === item;
  }

  scrollToBottom() {
    try {
      this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
    } catch (err) { }
  }

  filterFiles(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target) {
      this.fileSearchKeyword = target.value.toLowerCase();
      this.filterDevices();
      if (this.selectedDevice) {
        this.filterSelectedDeviceFiles();
      }
    }
  }

  filterDevices() {
    this.filteredDevices = this.devices.map(device => ({
      ...device,
      files: device.files.filter(file => file.toLowerCase().includes(this.fileSearchKeyword))
    })).filter(device => device.files.length > 0);
  }

  filterSelectedDeviceFiles() {
    if (this.selectedDevice) {
      this.filteredSelectedDeviceFiles = this.selectedDevice.files.filter((file: string) =>
        file.toLowerCase().includes(this.fileSearchKeyword)
      );
    } else {
      this.filteredSelectedDeviceFiles = [];
    }
  }
}
