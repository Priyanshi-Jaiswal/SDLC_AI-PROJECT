import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators, FormArray } from '@angular/forms'; // Import FormBuilder and FormArray
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AppService } from '../../../app.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-add-userstory',
  templateUrl: './add-userstory.component.html',
  styleUrls: ['./add-userstory.component.scss']
})
export class AddUserstoryComponent implements OnInit {
  
  // Inject FormBuilder
  constructor(
    public dialogRef: MatDialogRef<AddUserstoryComponent>, 
    @Inject(MAT_DIALOG_DATA) public data: any, 
    private appService: AppService,
    private fb: FormBuilder // Inject FormBuilder
  ) { }

  userStoryForm!: FormGroup;
  selectedValue!: number;
  selectedProject: any;
  projects: any;
  userStories: any;
  epics: any[] = []; 
  currentUserId: string = '';
  functionalRequirements: any[] = [];

  isEditMode: boolean = false;
  jiraLink: { url: string, key: string } | null = null;
  // dialogTitleExtension: string = '';
  private readonly jiraBaseUrl = 'https://iotpegenai.atlassian.net/browse/'; 

  ngOnInit(): void {  
    this.currentUserId = this.appService.getUser();
    console.log('AddUserstoryComponent ngOnInit - currentUserId:', this.currentUserId); // DEBUG

    this.getProjectData();
    this.isEditMode = this.data && this.data.isEdit;

  if (this.isEditMode && this.data.jiraid) {
    this.jiraLink = { key: this.data.jiraid, url: this.jiraBaseUrl + this.data.jiraid };
  }

    this.userStoryForm = this.fb.group({ // Use FormBuilder to create the form
      "project": ["", Validators.required],
      "fr_id": ["", Validators.required],
      "frTitle": [{value: '', disabled: true}],
      "asA": ["", Validators.required],
      "iWantTo": ["", Validators.required],
      "soThat": [""],
      "scenarios": this.fb.array([]) // Initialize with one scenario
    });

    this.userStoryForm.get('fr_id')?.valueChanges.subscribe(selectedId => {
      // FIXED: Finding by 'jira_id'
      const selectedFr = this.functionalRequirements.find(fr => fr.jira_id === selectedId);
      if (selectedFr) {
          // FIXED: Using 'Requirement Description' from your logs
          const desc = selectedFr['Requirement Description'] || selectedFr['Req ID'] || '';
          this.userStoryForm.get('frTitle')?.setValue(desc);
      } else {
          this.userStoryForm.get('frTitle')?.setValue('');
      }
  });

    if (this.isEditMode) {
      this.populateForm(this.data.userStoryData);
    } else {
      // If it's create mode, ensure there is at least one blank scenario
      this.addScenario();
    }
  }

  // Getter for easy access to the 'scenarios' FormArray in the template
  get scenarios(): FormArray {
    return this.userStoryForm.get('scenarios') as FormArray;
  }

  // Method to create a new scenario FormGroup
  createScenario(): FormGroup {
    return this.fb.group({
      description: [""] // Each scenario has a description
    });
  }

  // Method to add a new scenario to the FormArray
  addScenario(): void {
    this.scenarios.push(this.createScenario());
  }

  // Method to remove a scenario from the FormArray
  removeScenario(index: number): void {
    this.scenarios.removeAt(index);
  }

  getProjectData() {
    this.appService.getProjectData().subscribe((result: any) => {
      this.projects = result["response"];
      if (this.isEditMode && this.data.userStoryData) { 
        const storyData = this.data.userStoryData;
        
        // Find the project object that matches the selected user story's projectname
        const selectedProject = this.projects.find((p: any) => p.title === storyData.projectname);
      }
    });
  }


  onProjectChange(event: any) {
    this.selectedProject = event.value;
    
    this.userStoryForm.get('fr_id')?.setValue(null); 
    this.functionalRequirements = [];
    
    if (this.selectedProject && this.selectedProject._id) {
        // Pass the project ID to our new logic
        this.fetchFunctionalReqs(this.selectedProject._id);
    } 
  }

  fetchFunctionalReqs(projectId: string, preSelectedEpicId: string | null = null): void {
    // 1. Get Selected Project Name
    const selectedProjectName = this.selectedProject ? this.selectedProject.title : '';
    
    this.appService.getAllFunctionalRequirements().subscribe({
        next: (result: any) => {
          const allDocs = Array.isArray(result) ? result : (result.response || []);
          
          // 2. Filter Documents by Project Name
          const matchingDocs = allDocs.filter((doc: any) => 
            doc.project_name && 
            doc.project_name.trim() === selectedProjectName.trim()
          );

          // 3. Flatten inner requirements
          let flatRequirements: any[] = [];
          matchingDocs.forEach((doc: any) => {
             if (doc.requirements && Array.isArray(doc.requirements)) {
                 flatRequirements.push(...doc.requirements);
             }
          });

          // 4. Filter for Valid 'jira_id' (Based on your logs)
          this.functionalRequirements = flatRequirements.filter((req: any) => 
              req.jira_id && req.jira_id.trim() !== ""
          );

          console.log("Final Dropdown Items:", this.functionalRequirements);

          // 5. Pre-select Logic
          if (preSelectedEpicId) {
             // Match against jira_id
             const exists = this.functionalRequirements.some((fr: any) => fr.jira_id === preSelectedEpicId);
             if (exists) {
                this.userStoryForm.get('fr_id')?.setValue(preSelectedEpicId);
             }
          }
        },
        error: (error) => {
          console.error('Error fetching FRs:', error);
          this.functionalRequirements = [];
        }
      });
  }

  populateForm(storyData: any): void {

    const fullTitle = storyData.title || '';
    
    let asA = '';
    let iWantTo = '';
    let soThat = '';
    let acceptanceCriteriaText = '';
    
    // Parsing logic remains the same (using the robust version)
    const asAMatch = fullTitle.match(/As a (.*?)(?=, I want to)/i);
    if (asAMatch && asAMatch[1]) {
        asA = asAMatch[1].trim();
    }
    const iWantToMatch = fullTitle.match(/I want to (.*?)(?:\. so that|\. Acceptance Criteria:|\.$|$)/i);
    if (iWantToMatch && iWantToMatch[1]) {
        iWantTo = iWantToMatch[1].replace(/\.$/, '').trim();
    }
    const soThatMatch = fullTitle.match(/so that (.*?)(?:\. Acceptance Criteria:|\.$|$)/i);
    if (soThatMatch && soThatMatch[1]) {
        soThat = soThatMatch[1].replace(/\.$/, '').trim();
    }
    const acMatch = fullTitle.match(/Acceptance Criteria: (.*)/i);
    if (acMatch && acMatch[1]) {
        acceptanceCriteriaText = acMatch[1].trim();
    }


    this.userStoryForm.patchValue({
        // The project is patched after projects are loaded in getProjectData
        epic: storyData.epic || null, // Will be patched later if epics are loaded
        asA: asA,
        iWantTo: iWantTo,
        soThat: soThat
    });

    const scenariosArray = this.scenarios;
    if (acceptanceCriteriaText) {
        const scenarioDescriptions = acceptanceCriteriaText.split(/Scenario \d+: /i).filter(s => s.length > 0);
        scenarioDescriptions.forEach(desc => {
            scenariosArray.push(this.fb.group({
                description: [desc.trim()] 
            }));
        });
    }

    if (scenariosArray.length === 0) {
        this.addScenario();
    }
  }

  onSubmit() {
    if (this.userStoryForm.invalid) {
        this.userStoryForm.markAllAsTouched();
        return;
    }
    
    const formValue = this.userStoryForm.getRawValue(); 

    // 1. Build the "As a... I want to..." string
    let userStoryText = `As a ${formValue.asA}, I want ${formValue.iWantTo}`;
    if (formValue.soThat) {
      userStoryText += `. so that ${formValue.soThat}.`;
    }

    // 2. Build the Acceptance Criteria text
    // We need this for the backend 'description' field
    const scenariosText = formValue.scenarios
      .map((sc: any, index: number) => `Scenario ${index + 1}: ${sc.description}`)
      .join('\n'); // Use newline for description readability
    
    // 3. Build the "Full Title" 
    // We MUST append scenarios to the title because your 'populateForm' Regex 
    // looks for "Acceptance Criteria:" inside the title to reload the form later.
    let fullTitleForDb = userStoryText;
    if (scenariosText) {
      fullTitleForDb += ` Acceptance Criteria: ${scenariosText}`;
    }

    // 4. Construct Payload matching Backend Requirements
   const payload = {
      "title": fullTitleForDb, 
      "description": scenariosText ||  userStoryText, 
      "project": formValue.project ? formValue.project._id : null,
      "fr_id": formValue.fr_id 
    };

    // Close dialog and pass the clean payload
    this.dialogRef.close(payload);
  }

  onClose() {
    this.dialogRef.close();
  }
}