import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DesignDocumentComponent } from './design-document.component';

describe('DesignDocumentComponent', () => {
  let component: DesignDocumentComponent;
  let fixture: ComponentFixture<DesignDocumentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DesignDocumentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DesignDocumentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
