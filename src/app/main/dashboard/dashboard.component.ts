import { Component, OnInit, OnDestroy } from '@angular/core';
import { DocumentsComponent } from '../documents/documents.component';
import { ContentEditorComponent } from '../content-editor/content-editor.component';
import { ChatInterfaceComponent } from '../chat-interface/chat-interface.component';

import { AppService } from '../../app.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  isShowSideNav = true;

  constructor(private appService: AppService) {
    this.appService.sideNavData
      .pipe(takeUntilDestroyed())
      .subscribe(res => {
        if (res === "" || res === true) {
          this.isShowSideNav = true;
        } else if (res === false) {
          this.isShowSideNav = false;
        }
      });
  }

  ngOnInit(): void { }
  ngOnDestroy(): void { }
}