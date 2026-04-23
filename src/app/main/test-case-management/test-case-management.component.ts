import { Component, OnInit, ChangeDetectorRef, ViewChild, ViewChildren, QueryList, AfterViewInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { AppService } from '../../../app/app.service';
import { CodeModel } from '@ngstack/code-editor';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSelect } from '@angular/material/select';

interface Tab {
    label: string;
    isNew?: boolean;
    isEditing?: boolean;
    editedLabel?: string;
}

@Component({
    selector: 'app-test-case-management',
    templateUrl: './test-case-management.component.html',
    styleUrls: ['./test-case-management.component.scss']
})

export class TestCaseManagementComponent implements OnInit, AfterViewInit {
    tabIndex: any;
    isShowSideNav = true;
    isLoading = false;
    isDisable = true;
    selectedLanguage: any;
    userStory: any;
    projects: any;
    selectedProject: any;
    userStoryData: any;
    path: any;
    jiraId: any;
    solution: any;
    output: any;
    isReloadNeed = false;
    isDoc = true;
    userStoryId: any;
    languages = ["Java", "Python", "Python-selenium", "JavaScript"];

    showRca: boolean[] = [];
    showOutput: boolean[] = [];
    isLoadingRca: boolean[] = [];
    isLoadingExecute: boolean[] = [];
    isShowCaseMsg: boolean[] = [];
    isShowScriptMsg: boolean[] = [];
    isLoadingScript: boolean[] = [];
    isDisableGenerateScript: boolean[] = [];

    status: any[] = [];
    bugId: any[] = [];
    bugKey: any[] = [];
    tabs: Tab[] = []; // Changed to an array of Tab interface
    testCases: any[] = [];
    rcaOutput: any[] = [];
    testCaseKey: any[] = [];
    testScripts: any[] = [];
    testScriptKey: any[] = [];
    testCaseIssues: any[] = [];
    testScriptIssues: any[] = [];
    testScriptOutput: any[] = [];
    selectedLanguages: any[] = [];
    selectedTabIndex = 0; // To manage the selected tab
    newTabIndexCounter = 1;

    codeModels: CodeModel[] = []; 
    editorOptions = {
        // contextmenu: true,
        // minimap: { enabled: true },
        readOnly: false, // You might want to make it readOnly conditionally
        automaticLayout: true, // Important for tabs/dynamic content
        
    };
    @ViewChildren('languageSelect') languageSelects!: QueryList<MatSelect>;

    constructor(private appService: AppService,
         private route: ActivatedRoute, 
         private router: Router, 
         private cdr: ChangeDetectorRef,
         private snackBar: MatSnackBar
        ) { }

        ngAfterViewInit() {
            console.log('QueryList of MatSelects after ngAfterViewInit:', this.languageSelects.toArray());
        
            this.languageSelects.changes.subscribe((list: QueryList<MatSelect>) => {
              console.log('MatSelects updated:', list.toArray());
            });
          }

    ngOnInit() {
        this.getProjectData();
        this.appService.sideNavData.subscribe(res => {
            if (res === "") {
                this.isShowSideNav = true;
            }
            if (res === true) {
                this.isShowSideNav = true;
            } else if (res === false) {
                this.isShowSideNav = false;
            }
        });
        this.route.queryParams.subscribe(params => {
            this.path = params['path'];
        });
        if (this.path) {
            this.isReloadNeed = true;
            this.getAllDetails();
        } else {
            this.isReloadNeed = false;
            this.reset();
        }
        this.router.events.subscribe(event => {
            if (event instanceof NavigationEnd) {
                if (event.urlAfterRedirects.endsWith('/testCaseManagement') && this.isReloadNeed) {
                    this.isReloadNeed = false;
                    this.ngOnInit();
                }
            }
        });
    }

    toggleLanguageDropdown(index: number): void {
        const selectInstance = this.languageSelects.toArray()[index];
    
        if (selectInstance) {
          console.log(`Attempting to open MatSelect for index ${index}`);
          selectInstance.open(); 
        } else {
          console.error(`Error: MatSelect instance not found for index ${index}. Check if #languageSelect is correctly applied in HTML and if *ngFor is working.`);
        }
      }

    getAllDetails() {
        this.appService.userStoryData.subscribe(res => {
            if (res) {
                if (res['isData']) {
                    this.userStory = res['userstory'];
                    this.userStoryId = res['userstory_id'];
                    this.isLoadingScript = [];
                    this.userStoryData = res['data']['response'];
                    this.jiraId = res['jiraid'];
                    this.selectedProject = this.userStoryData[0]['project'];
                    this.resetTabRelatedData();
                    for (let i = 0; i < this.userStoryData.length; i++) {
                        this.addExistingTab(this.userStoryData[i], i);
                    }
                    this.newTabIndexCounter = this.tabs.length + 1;
                } else if (!res['isData']) {
                    this.isDisable = false;
                    this.jiraId = res['jiraid'];
                    this.userStory = res['userstory'];
                    this.userStoryId = res['userstory_id'];
                    this.selectedProject = res['project'];
                    this.resetTabRelatedData();
                }
            }
        });
    }

    addExistingTab(data: any, index: number) {
        this.tabs.push({ label: "Test Case " + (index + 1).toString() });
        console.log("_id : ", data["_id"]);
        const testcase = {
            tc_id: data["_id"] ? String(data["_id"]) : "",
            testcase: data["testcase"]
        };
        console.log("tc_id-1: ", testcase["tc_id"]);
        this.testCases.push(testcase);
        this.testCaseIssues.push(data['tc_jira']);
        this.testCaseKey.push(data['tc_jira'] ? data['tc_jira'].split("browse/")[1] : '');
        this.testScripts.push(data['testscript'] ? data['testscript'] : "");

        this.codeModels.push({
          language: this.mapLanguageToMonaco(data['language']), // Map to Monaco language ID
          uri: `main-${index}.txt`, // Unique URI for each editor
          value: data['testscript'] ? data['testscript'] : ""
      });
      console.log("tc_id-2: ", testcase["tc_id"]);

        this.testScriptIssues.push(data['ts_jira']);
        this.testScriptKey.push(data['ts_jira'] ? data['ts_jira'].split("browse/")[1] : '');
        this.selectedLanguages.push(data['language']);
        this.testScriptOutput.push(data['testScriptOutput']);
        this.status.push(data['testScriptStatus'] ? data['testScriptStatus'].toUpperCase() : data['testScriptStatus']);
        this.rcaOutput.push(data['rcaOutput'] ? data['rcaOutput'] : "");
        this.showRca.push(!!data['rcaOutput']);
        this.showOutput.push(!!data['testScriptOutput']);
        this.bugId.push(data['bug_id'] ? data['bug_id'] : "");
        this.bugKey.push(data['bug_id'] ? data['bug_id'].split("browse/")[1] : "");
        this.isLoadingRca.push(false);
        this.isLoadingExecute.push(false);
        this.isShowCaseMsg.push(false);
        this.isShowScriptMsg.push(false);
        this.isLoadingScript.push(false);
        this.isDisableGenerateScript.push(!!data['testscript']);
        console.log("tc_id-3: ", testcase["tc_id"]);
    }

    getProjectData() {
        this.appService.getProjectData().subscribe((result: any) => {
            this.projects = result["response"];
        })
    }

    onProjectChange(event: any) {
        this.isDisable = false;
        this.selectedProject = event.value;
    }

    onDropDownChange(event: any, index: any) {
        this.isDisableGenerateScript.splice(index, 1, false);
        this.selectedLanguages[index] = event.value;
        this.cdr.detectChanges(); 
    }

    jiraTestCase(testcase: any, index: any) {
        console.log("tc_id-4: ", testcase["tc_id"]);
        if (this.testCaseKey[index]) {
            this.isShowCaseMsg.splice(index, 1, true);
            const array = testcase['testcase'].split("Preconditions:");
            const obj = {
                "tc_id": testcase['tc_id'],
                "testcase": array[0] + "Preconditions: " + array[1],
            };
            this.appService.updateJira(obj, this.testCaseKey[index]).subscribe(() => {
                this.isShowCaseMsg.splice(index, 1, false);
            });
            console.log("tc_id-5: ", testcase["tc_id"]);
        } else {
            console.log("tc_id-6: ", testcase["tc_id"]);
            this.isShowCaseMsg.splice(index, 1, true);
            const array = testcase['testcase'].split("Preconditions:");
            const obj = {
                "tc_id": testcase['tc_id'],
                "summary": array[0],
                "project_id": this.selectedProject
            };
            this.appService.createJira(obj).subscribe((result: any) => {
                this.isShowCaseMsg.splice(index, 1, false);
                const issue = result;
                this.testCaseIssues[index] = issue["issue"];
                if (issue) {
                    this.testCaseKey[index] = issue["issue"].split("browse/")[1];
                }
            });
            console.log("tc_id-7: ", testcase["tc_id"]);
        }
    }

    generateScript(testcase: any, index: any) {
        console.log("DEBUG: testcase object before sending:", testcase);
        console.log("DEBUG: tc_id value before sending:", testcase["tc_id"]);

        const languageForThisTab = this.selectedLanguages[index] || 'Python';

      this.isDisableGenerateScript[index] = true;
      this.isLoadingScript[index] = true;
      const languageForScript = this.selectedLanguages[index] || this.languages[0];
      //   const selectedLanguageForTab = this.selectedLanguages[index] || this.languages[0]; // Use selected language or default
      
      this.appService.getAnswer({ "question": testcase['testcase'], "tc_id": testcase["tc_id"], "language": languageForThisTab, "project": this.selectedProject }, "testscripts").subscribe((res: any) => {
          const response = res;
          this.testScripts[index] = response["answer"]; // Update the string value
          this.codeModels[index] = {
              language: this.mapLanguageToMonaco(languageForThisTab),
              uri: `main-${index}.txt`,
              value: response["answer"]
          };
          console.log("tc_id-9: ", testcase["tc_id"]);
          this.isLoadingScript[index] = false;
          this.cdr.detectChanges();
      });
  }

    jiraTestScript(testcase: any, index: any) {
        if (this.testScriptKey[index]) {
            this.isShowScriptMsg[index] = true;
            const obj = {
                "jira_id": this.testScriptKey[index],
                "tc_id": this.testCases[index]['tc_id'],
                "testscript": this.testScripts[index]
            };
            this.appService.updateChildJira(obj).subscribe(() => {
                this.isShowScriptMsg[index] = false;
            });
        } else {
            this.isShowScriptMsg[index] = true;
            if (this.testCaseIssues[index]) {
                const parentKey = this.testCaseIssues[index].split("browse/")[1];
                const array = testcase['testcase'].split("Preconditions:");
                const obj = {
                    "parentkey": parentKey,
                    "testcase_title": array[0],
                    "tc_id": this.testCases[index]['tc_id'],
                    "testscript": this.testScripts[index]
                };
                this.appService.createChildJira(obj).subscribe((result: any) => {
                    this.isShowScriptMsg[index] = false;
                    const issue = result;
                    this.testScriptIssues[index] = issue["issue"];
                    if (issue) {
                        this.testScriptKey[index] = issue["issue"].split("browse/")[1];
                    }
                    this.cdr.detectChanges();
                });
            }
        }
    }

    onCodeChanged(value: any, index: any) {
        this.testScripts[index] = value;
    }

    submit() {
        if (!this.selectedProject) {
            alert("Please select project");
            return;
        }
        this.isDisable = true;
        this.isLoading = true; 
        const user = this.appService.getUser();
        this.appService.getAnswer({ "question": this.userStory, "user": user, "project": this.selectedProject, "userstory_id": this.userStoryId ? this.userStoryId : "" }, "testcases").subscribe(res => {
            this.isLoading = false;
            if (Array.isArray(res) && res.length > 0 && res[0]['testcase'] === "Please upload the document before querying") {
                this.isDoc = false;
                this.resetTabRelatedData();
            } else if (Array.isArray(res)) {
                this.isDoc = true;
                this.resetTabRelatedData();
                for (let i = 0; i < res.length; i++) {
                    // console.log(res[i]);
                    this.addNewlyGeneratedTab(res[i], i);
                }
            } else {
                this.isDoc = true;
                this.resetTabRelatedData();
            }
            this.cdr.detectChanges();
        });
    }

    addNewlyGeneratedTab(testCaseData: any, index: number) {
        // this.tabs.push({ label: `Test Case ${this.tabs.filter(t => !t.isNew).length + 1}` });
        
        const tabLabel = `Test Case ${this.tabs.filter(t => !t.isNew).length + 1}`;
        this.tabs.push({ label: tabLabel });

        console.log(testCaseData);
        this.testCases.push({ tc_id: testCaseData.tc_id ? String(testCaseData.tc_id) : "", testcase: testCaseData.testcase });
        this.testCaseIssues.push("");
        this.testCaseKey.push("");
        this.testScripts.push("");

        this.codeModels.push({
          language: 'plaintext', // Default language for new empty script
          uri: `main-${this.tabs.length - 1}.txt`,
          value: ""
      });

        this.testScriptIssues.push("");
        this.testScriptKey.push("");
        this.bugId.push("");
        this.bugKey.push("");
        this.showRca.push(false);
        this.showOutput.push(false);
        this.isLoadingRca.push(false);
        this.isLoadingExecute.push(false);
        this.isShowCaseMsg.push(false);
        this.isShowScriptMsg.push(false);
        this.isLoadingScript.push(false);
        this.isDisableGenerateScript.push(true);

        this.selectedLanguages.push("");
    }

    addNewTab() {

        const newLabel = `Test Case ${this.newTabIndexCounter}`;
        this.tabs.push({ label: newLabel, isNew: true, isEditing: true, editedLabel: newLabel });
        this.newTabIndexCounter++; // Increment for the next new tab

        // this.tabs.push({ label: `New Test Case ${this.newTabIndexCounter++}`, isNew: true });
        this.testCases.push({ tc_id: "", testcase: "" });
        this.testCaseIssues.push("");
        this.testCaseKey.push("");
        this.testScripts.push("");

        this.codeModels.push({
          language: 'plaintext', // Default language for new empty script
          uri: `main-${this.tabs.length - 1}.txt`,
          value: ""
      });

        this.testScriptIssues.push("");
        this.testScriptKey.push("");
        this.bugId.push("");
        this.bugKey.push("");
        this.showRca.push(false);
        this.showOutput.push(false);
        this.isLoadingRca.push(false);
        this.isLoadingExecute.push(false);
        this.isShowCaseMsg.push(false);
        this.isShowScriptMsg.push(false);
        this.isLoadingScript.push(false);
        this.isDisableGenerateScript.push(true);
        this.selectedTabIndex = this.tabs.length - 1; // Select the new tab

        this.selectedLanguages.push("");
        this.cdr.detectChanges();
    }


    enableTabEdit(index: number, event: Event) {
        event.stopPropagation(); // Prevent tab selection change
        this.tabs.forEach((tab, i) => {
            if (i !== index) {
                tab.isEditing = false; // Disable editing on other tabs
                tab.label = tab.editedLabel || tab.label; // Revert other tabs if they were being edited
            }
        });

        const tab = this.tabs[index];
        tab.isEditing = true;
        tab.editedLabel = tab.label; // Initialize editedLabel with current label
        this.cdr.detectChanges(); // To update the input field
        // Focus the input field after it's rendered (optional, might need a slight delay)
        setTimeout(() => {
            const inputElement = document.getElementById(`tab-input-${index}`) as HTMLInputElement;
            if (inputElement) {
                inputElement.focus();
                inputElement.select(); // Select all text
            }
        }, 0);
    }

    saveTabName(index: number, event: Event) {
        // Prevent default form submission or other events
        event.stopPropagation();
        event.preventDefault();

        const tab = this.tabs[index];
        if (tab.editedLabel && tab.editedLabel.trim() !== '') {
            tab.label = tab.editedLabel.trim();
        } else {
            // Revert to original if input is empty
            tab.editedLabel = tab.label;
            this.snackBar.open("Tab name cannot be empty.", "Dismiss", { duration: 2000 });
        }
        tab.isEditing = false;
        this.cdr.detectChanges();
    }

    cancelTabEdit(index: number, event: Event) {
        event.stopPropagation();
        event.preventDefault();
        const tab = this.tabs[index];
        tab.isEditing = false;
        tab.editedLabel = tab.label; // Revert editedLabel to original
        this.cdr.detectChanges();
    }

    handleTabInputKeydown(index: number, event: KeyboardEvent) {
        if (event.key === 'Enter') {
            this.saveTabName(index, event);
        } else if (event.key === 'Escape') {
            this.cancelTabEdit(index, event);
        }
    }


    reset() {
        this.userStory = "";
        this.userStoryId = "";
        this.jiraId = "";
        this.isLoading = false;
        this.resetTabRelatedData();
        this.cdr.detectChanges();
    }

    resetTabRelatedData() {
        this.tabs = [];
        this.testCaseIssues = [];
        this.testCaseKey = [];
        this.testCases = [];
        this.testScriptIssues = [];
        this.testScriptKey = [];
        this.testScripts = [];
        this.selectedLanguage = "";
        this.selectedLanguages = [];
        this.testScriptOutput = [];
        this.rcaOutput = [];
        this.status = [];
        this.showRca = [];
        this.bugId = [];
        this.bugKey = [];
        this.showOutput = [];
        this.isLoadingRca = [];
        this.isLoadingExecute = [];
        this.isShowCaseMsg = [];
        this.isShowScriptMsg = [];
        this.isLoadingScript = [];
        this.isDisableGenerateScript = [];
        this.newTabIndexCounter = 1;

        this.codeModels = [];
    }

    closeTab(index: number, event: MouseEvent) {
        event.stopPropagation(); // Prevent tab selection change

        const tabToRemove = this.tabs[index];
        if (!tabToRemove.isNew && this.testCases[index]?.tc_id) {
            const tc_id = this.testCases[index]["tc_id"];
            this.appService.deleteTestCase(tc_id).subscribe(() => {
                this.removeTabData(index);
            });
        } else {
            this.removeTabData(index);
        }
    }

    removeTabData(index: number) {
      this.tabs.splice(index, 1);
      this.testCases.splice(index, 1);
      this.testCaseIssues.splice(index, 1);
      this.testCaseKey.splice(index, 1);
      this.testScripts.splice(index, 1);
      this.testScriptIssues.splice(index, 1);
      this.testScriptKey.splice(index, 1);
      this.selectedLanguages.splice(index, 1);
      this.isShowCaseMsg.splice(index, 1);
      this.isShowScriptMsg.splice(index, 1);
      this.isDisableGenerateScript.splice(index, 1);
      this.testScriptOutput.splice(index, 1);
      this.status.splice(index, 1);
      this.rcaOutput.splice(index, 1);
      this.showRca.splice(index, 1);
      this.showOutput.splice(index, 1);
      this.bugId.splice(index, 1);
      this.bugKey.splice(index, 1);
      this.isLoadingRca.splice(index, 1);
      this.isLoadingExecute.splice(index, 1);
      this.isLoadingScript.splice(index, 1);

      this.codeModels.splice(index, 1);

    if (this.tabs.length > 0) {
      if (index === this.selectedTabIndex) {
        const newIndex = Math.min(index, this.tabs.length - 1);
        this.selectedTabIndex = Math.max(0, newIndex);
    } else if (index < this.selectedTabIndex) {
        this.selectedTabIndex--;
    }
  } else {
      this.selectedTabIndex = 0;
      this.newTabIndexCounter = 1;
  }
  this.cdr.detectChanges();
  }

  execute(index: any) {
    this.status[index] = "";
    this.bugId[index] = "";
    this.bugKey[index] = "";
    this.rcaOutput[index] = "";
    this.testScriptOutput[index] = "";
    this.showRca[index] = false;
    this.isLoadingRca[index] = false;
    this.showOutput[index] = true;
    this.isLoadingExecute[index] = true;
    const obj = {
        "project": this.selectedProject,
        "script_content": this.testScripts[index],
        "tc_jira": this.testCaseKey[index],
        "tc_issue": this.testCaseIssues[index],
        "ts_jira_key": this.testScriptKey[index]
    };
    this.appService.execute(obj).subscribe((res: any) => {
        const output = res["output"];
        const status = res['status'] ? res['status'].toUpperCase() : 'not executed';
        const bugId = res["bug_id"];
        if (bugId) {
            this.bugId[index] = bugId;
            this.bugKey[index] = bugId.split('browse/')[1];
        } else {
            this.bugId[index] = "";
            this.bugKey[index] = "";
        }
        this.testScriptOutput[index] = output;
        this.status[index] = status;
        this.isLoadingExecute[index] = false;
        this.cdr.detectChanges();
    });
}

rca(index: any) {
    this.showRca[index] = true;
    this.isLoadingRca[index] = true;
    const obj = {
        "script_content": this.testScripts[index],
        "output": this.testScriptOutput[index],
        "testcase": this.testCases[index]["testcase"],
        "project": this.selectedProject,
        "tc_jira": this.testCaseKey[index]
    };
    this.appService.rca(obj).subscribe((res: any) => {
        const solution = res['answer'];
        this.rcaOutput[index] = solution;
        this.isLoadingRca[index] = false;
        this.cdr.detectChanges();
    });
}


    mapLanguageToMonaco(lang: string): string {
      switch (lang.toLowerCase()) {
          case 'python':
          case 'python-selenium': // Assuming Python-selenium uses Python syntax
              return 'python';
          case 'java':
              return 'java';
          case 'javascript':
              return 'javascript';
          default:
              return 'plaintext'; // Default to plain text if not recognized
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
  
}
  
