import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FunctionalReqComponent } from './functional-req.component';

describe('FunctionalReqComponent', () => {
  let component: FunctionalReqComponent;
  let fixture: ComponentFixture<FunctionalReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [FunctionalReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FunctionalReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
