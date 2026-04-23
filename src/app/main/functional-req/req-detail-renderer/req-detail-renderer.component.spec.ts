import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReqDetailRendererComponent } from './req-detail-renderer.component';

describe('ReqDetailRendererComponent', () => {
  let component: ReqDetailRendererComponent;
  let fixture: ComponentFixture<ReqDetailRendererComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ReqDetailRendererComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReqDetailRendererComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
